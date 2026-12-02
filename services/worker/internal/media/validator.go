package media

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"net/http"
	"strings"
)

var ErrBlockedMediaType = errors.New("media type blocked for security (SVG/HTML/script not allowed)")

var allowedMIME = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/avif": true,
	"audio/mpeg": true,
	"audio/ogg":  true,
	"audio/mp4":  true,
	"audio/wav":  true,
}

// ValidationResult holds verified file metadata after magic-byte inspection.
type ValidationResult struct {
	DetectedMIME string
	SHA256       string
	SizeBytes    int64
}

// ValidateMagicBytes checks actual file bytes against strict MIME allowlist and blocks SVG/HTML payloads.
func ValidateMagicBytes(data []byte, declaredMIME string) (ValidationResult, error) {
	if len(data) == 0 {
		return ValidationResult{}, errors.New("empty payload")
	}

	prefixLower := strings.ToLower(string(data[:min(len(data), 512)]))
	if strings.Contains(prefixLower, "<svg") ||
		strings.Contains(prefixLower, "<html") ||
		strings.Contains(prefixLower, "<!doctype html") ||
		strings.Contains(prefixLower, "<script") {
		return ValidationResult{}, ErrBlockedMediaType
	}

	detected := detectSignature(data)
	if !allowedMIME[detected] {
		return ValidationResult{}, fmt.Errorf("unsupported detected MIME %q", detected)
	}
	if declaredMIME != "" && detected != declaredMIME {
		// Allow audio/mp4 vs video/mp4 brand variants only if normalized; otherwise reject mismatch
		return ValidationResult{}, fmt.Errorf("MIME mismatch: declared %q, detected %q", declaredMIME, detected)
	}

	sum := sha256.Sum256(data)
	return ValidationResult{
		DetectedMIME: detected,
		SHA256:       hex.EncodeToString(sum[:]),
		SizeBytes:    int64(len(data)),
	}, nil
}

func detectSignature(data []byte) string {
	// Check AVIF (ISOBMFF ftypavif / ftypavis)
	if len(data) >= 12 && bytes.Equal(data[4:8], []byte("ftyp")) {
		brand := string(data[8:12])
		if brand == "avif" || brand == "avis" {
			return "image/avif"
		}
		if brand == "M4A " || brand == "mp42" || brand == "isom" {
			return "audio/mp4"
		}
	}
	// Check WebP RIFF....WEBP
	if len(data) >= 12 && bytes.Equal(data[0:4], []byte("RIFF")) && bytes.Equal(data[8:12], []byte("WEBP")) {
		return "image/webp"
	}
	// Check WAV RIFF....WAVE
	if len(data) >= 12 && bytes.Equal(data[0:4], []byte("RIFF")) && bytes.Equal(data[8:12], []byte("WAVE")) {
		return "audio/wav"
	}
	// Check OGG
	if len(data) >= 4 && bytes.Equal(data[0:4], []byte("OggS")) {
		return "audio/ogg"
	}
	// Check MP3 (ID3 tag or MPEG sync frame)
	if len(data) >= 3 && bytes.Equal(data[0:3], []byte("ID3")) {
		return "audio/mpeg"
	}
	if len(data) >= 2 && data[0] == 0xFF && (data[1]&0xE0) == 0xE0 {
		return "audio/mpeg"
	}

	sniffed := http.DetectContentType(data)
	if i := strings.IndexByte(sniffed, ';'); i >= 0 {
		sniffed = strings.TrimSpace(sniffed[:i])
	}
	return sniffed
}
