package outbox

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const MaxAttempts = 5

// ComputeBackoff calculates exponential retry delay capped at 30 minutes.
func ComputeBackoff(attempts int) time.Duration {
	if attempts < 1 {
		attempts = 1
	}
	delay := time.Duration(1<<min(attempts-1, 6)) * 10 * time.Second
	if delay > 30*time.Minute {
		return 30 * time.Minute
	}
	return delay
}

type Event struct {
	ID          int64
	AggregateID string
	EventType   string
	Payload     json.RawMessage
	Attempts    int
}

type Handler func(ctx context.Context, tx pgx.Tx, ev Event) error

// PollOnce claims up to batchSize pending events using FOR UPDATE SKIP LOCKED.
func PollOnce(ctx context.Context, pool *pgxpool.Pool, batchSize int, handle Handler) (int, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	rows, err := tx.Query(ctx, `
		SELECT id, aggregate_id::text, event_type, payload, attempts
		FROM outbox_events
		WHERE processed_at IS NULL
		  AND dead_lettered_at IS NULL
		  AND next_retry_at <= now()
		ORDER BY id ASC
		LIMIT $1
		FOR UPDATE SKIP LOCKED
	`, batchSize)
	if err != nil {
		return 0, fmt.Errorf("poll outbox: %w", err)
	}

	var events []Event
	for rows.Next() {
		var ev Event
		if scanErr := rows.Scan(&ev.ID, &ev.AggregateID, &ev.EventType, &ev.Payload, &ev.Attempts); scanErr != nil {
			rows.Close()
			return 0, scanErr
		}
		events = append(events, ev)
	}
	rows.Close()

	for _, ev := range events {
		if err := handle(ctx, tx, ev); err != nil {
			nextAttempt := ev.Attempts + 1
			if nextAttempt >= MaxAttempts {
				_, _ = tx.Exec(ctx, `
					UPDATE outbox_events
					SET attempts = $2, last_error = $3, dead_lettered_at = now()
					WHERE id = $1
				`, ev.ID, nextAttempt, err.Error())
			} else {
				retryAt := time.Now().Add(ComputeBackoff(nextAttempt))
				_, _ = tx.Exec(ctx, `
					UPDATE outbox_events
					SET attempts = $2, last_error = $3, next_retry_at = $4
					WHERE id = $1
				`, ev.ID, nextAttempt, err.Error(), retryAt)
			}
			continue
		}
		if _, err := tx.Exec(ctx, `UPDATE outbox_events SET processed_at = now() WHERE id = $1`, ev.ID); err != nil {
			return 0, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, fmt.Errorf("commit outbox tx: %w", err)
	}
	return len(events), nil
}
