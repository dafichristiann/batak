package media

import (
	"bytes"
	"context"
	"encoding/binary"
	"fmt"
	"io"
	"net"
	"strings"
	"time"
)

// ScanClamAV streams bytes over TCP to clamd (INSTREAM protocol).
// Returns nil if clean, or an error if infected or unreachable.
func ScanClamAV(ctx context.Context, addr string, payload []byte) error {
	d := net.Dialer{Timeout: 5 * time.Second}
	conn, err := d.DialContext(ctx, "tcp", addr)
	if err != nil {
		return fmt.Errorf("connect clamd %s: %w", addr, err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(30 * time.Second))

	if _, err := conn.Write([]byte("zINSTREAM\x00")); err != nil {
		return fmt.Errorf("write INSTREAM header: %w", err)
	}

	const chunkSize = 32 * 1024
	var lenBuf [4]byte
	for offset := 0; offset < len(payload); offset += chunkSize {
		end := min(offset+chunkSize, len(payload))
		chunk := payload[offset:end]
		binary.BigEndian.PutUint32(lenBuf[:], uint32(len(chunk)))
		if _, err := conn.Write(lenBuf[:]); err != nil {
			return fmt.Errorf("write chunk length: %w", err)
		}
		if _, err := conn.Write(chunk); err != nil {
			return fmt.Errorf("write chunk data: %w", err)
		}
	}

	binary.BigEndian.PutUint32(lenBuf[:], 0)
	if _, err := conn.Write(lenBuf[:]); err != nil {
		return fmt.Errorf("write EOF chunk: %w", err)
	}

	resp, err := io.ReadAll(io.LimitReader(conn, 4096))
	if err != nil {
		return fmt.Errorf("read clamd response: %w", err)
	}
	respStr := strings.TrimSpace(string(bytes.TrimRight(resp, "\x00")))
	if !strings.HasSuffix(respStr, "OK") {
		return fmt.Errorf("clamd rejected file: %s", respStr)
	}
	return nil
}
