package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tanahbatak/worker/internal/kinship"
	"github.com/tanahbatak/worker/internal/outbox"
	"github.com/tanahbatak/worker/internal/script"
	"github.com/tanahbatak/worker/internal/search"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	dbURL := os.Getenv("WORKER_DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgresql://go_worker:changeme_worker_dev@localhost:6432/tanahbatak?sslmode=disable"
	}

	cfg, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		log.Fatalf("invalid WORKER_DATABASE_URL: %v", err)
	}
	// Wajib untuk PgBouncer Transaction Mode
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeExec

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		log.Fatalf("connect postgres: %v", err)
	}
	defer pool.Close()

	if len(os.Args) > 1 && os.Args[1] == "cleanup-pii" {
		if err := anonymizeExpiredCorrectionEmails(ctx, pool); err != nil {
			log.Fatalf("cleanup-pii failed: %v", err)
		}
		log.Println("UU PDP 90-day correction_reports email anonymization completed")
		return
	}

	httpAddr := os.Getenv("WORKER_HTTP_ADDR")
	if httpAddr == "" {
		httpAddr = ":8081"
	}
	srv := startInternalHTTPServer(httpAddr, pool)
	defer func() {
		shutCtx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutCtx)
	}()

	log.Printf("Tanah Batak Go Worker started (PgBouncer QueryExecModeExec, HTTP %s)", httpAddr)
	drainOutbox := func() {
		for {
			processed, err := outbox.PollOnce(ctx, pool, 50, handleEvent)
			if err != nil {
				log.Printf("outbox poll error: %v", err)
				return
			}
			if processed > 0 {
				log.Printf("processed %d outbox events", processed)
			}
			if processed < 50 {
				return
			}
		}
	}
	drainOutbox()

	ticker := time.NewTicker(2 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			log.Println("Worker shutting down cleanly")
			return
		case <-ticker.C:
			drainOutbox()
		}
	}
}

func startInternalHTTPServer(addr string, pool *pgxpool.Pool) *http.Server {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "tanahbatak-go-worker"})
	})

	mux.HandleFunc("POST /internal/script/convert", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Text    string `json:"text"`
			Variant string `json:"variant"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		variant := r.URL.Query().Get("variant")
		if variant == "" {
			variant = body.Variant
		}
		res := script.Convert(body.Text, variant)
		writeJSON(w, http.StatusOK, res)
	})

	mux.HandleFunc("POST /internal/kinship/relation", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			FromSlug string             `json:"fromSlug"`
			ToSlug   string             `json:"toSlug"`
			Clans    []kinship.ClanNode `json:"clans,omitempty"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
			return
		}
		nodes := body.Clans
		if len(nodes) == 0 {
			loaded, err := loadClanNodesFromDB(r.Context(), pool)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
				return
			}
			nodes = loaded
		}
		res, err := kinship.Analyze(nodes, body.FromSlug, body.ToSlug)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, res)
	})

	srv := &http.Server{Addr: addr, Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Printf("internal HTTP server error: %v", err)
		}
	}()
	return srv
}

func loadClanNodesFromDB(ctx context.Context, pool *pgxpool.Pool) ([]kinship.ClanNode, error) {
	rows, err := pool.Query(ctx, `
		SELECT
			ci.slug,
			c.name,
			COALESCE(
				(SELECT array_agg(pci.slug)
				 FROM clan_puak cp
				 JOIN content_items pci ON pci.id = cp.puak_id
				 WHERE cp.clan_id = c.id),
				'{}'::text[]
			) AS puak_slugs,
			COALESCE(
				(SELECT par_ci.slug
				 FROM clan_relations cr
				 JOIN content_items par_ci ON par_ci.id = cr.parent_id
				 WHERE cr.child_id = c.id AND cr.relation = 'descendant'
				 LIMIT 1),
				''
			) AS parent_slug
		FROM clans c
		JOIN content_items ci ON ci.id = c.id
		WHERE ci.status = 'published'
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var nodes []kinship.ClanNode
	for rows.Next() {
		var n kinship.ClanNode
		if err := rows.Scan(&n.Slug, &n.Name, &n.PuakSlugs, &n.ParentSlug); err != nil {
			return nil, err
		}
		nodes = append(nodes, n)
	}
	return nodes, rows.Err()
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func handleEvent(ctx context.Context, tx pgx.Tx, ev outbox.Event) error {
	switch ev.EventType {
	case "content.published", "content.updated", "content.archived":
		return syncSearchDocument(ctx, tx, ev)
	case "media.scan_requested":
		return nil
	default:
		return fmt.Errorf("unknown outbox event_type: %s", ev.EventType)
	}
}

type searchPayload struct {
	Locale      string   `json:"locale"`
	ContentType string   `json:"content_type"`
	Status      string   `json:"status"`
	Sensitivity string   `json:"sensitivity"`
	Title       string   `json:"title"`
	Aliases     []string `json:"aliases"`
	BodyPlain   string   `json:"body_plain"`
	PuakIDs     []string `json:"puak_ids"`
}

func syncSearchDocument(ctx context.Context, tx pgx.Tx, ev outbox.Event) error {
	var p searchPayload
	if err := json.Unmarshal(ev.Payload, &p); err != nil {
		return fmt.Errorf("decode search payload: %w", err)
	}
	if p.Locale == "" {
		p.Locale = "id"
	}
	t, a, b := search.BuildSearchBlob(p.Title, p.Aliases, p.BodyPlain)
	_, err := tx.Exec(ctx, `
		INSERT INTO search_documents (
			content_id, locale, content_type, status, sensitivity,
			title, aliases_text, body_plain, puak_ids, search_vector
		)
		VALUES (
			$1::uuid, $2, $3::content_entity_type, $4::content_status, $5::sensitivity_level,
			$6, $7, $8, $9::uuid[],
			setweight(to_tsvector('simple', $6), 'A') ||
			setweight(to_tsvector('simple', $7), 'B') ||
			setweight(to_tsvector('simple', $8), 'C')
		)
		ON CONFLICT (content_id, locale) DO UPDATE SET
			status = EXCLUDED.status,
			sensitivity = EXCLUDED.sensitivity,
			title = EXCLUDED.title,
			aliases_text = EXCLUDED.aliases_text,
			body_plain = EXCLUDED.body_plain,
			puak_ids = EXCLUDED.puak_ids,
			search_vector = EXCLUDED.search_vector
	`, ev.AggregateID, p.Locale, p.ContentType, p.Status, p.Sensitivity, t, a, b, p.PuakIDs)
	return err
}

func anonymizeExpiredCorrectionEmails(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		UPDATE correction_reports
		SET reporter_email = NULL
		WHERE status IN ('resolved', 'rejected')
		  AND resolved_at <= now() - interval '90 days'
		  AND reporter_email IS NOT NULL
	`)
	return err
}
