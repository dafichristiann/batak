package media

import "testing"

func TestValidateMagicBytes(t *testing.T) {
	tests := []struct {
		name     string
		data     []byte
		declared string
		wantMIME string
		wantErr  bool
	}{
		{
			name:     "valid jpeg",
			data:     []byte{0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 'J', 'F', 'I', 'F', 0x00},
			declared: "image/jpeg",
			wantMIME: "image/jpeg",
		},
		{
			name:     "valid png",
			data:     []byte{0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 0},
			declared: "image/png",
			wantMIME: "image/png",
		},
		{
			name:     "valid webp",
			data:     []byte{'R', 'I', 'F', 'F', 0x24, 0, 0, 0, 'W', 'E', 'B', 'P', 'V', 'P', '8', ' '},
			declared: "image/webp",
			wantMIME: "image/webp",
		},
		{
			name:     "valid avif",
			data:     []byte{0, 0, 0, 0x18, 'f', 't', 'y', 'p', 'a', 'v', 'i', 'f'},
			declared: "image/avif",
			wantMIME: "image/avif",
		},
		{
			name:     "valid mp3 id3",
			data:     []byte{'I', 'D', '3', 0x04, 0x00, 0x00, 0x00, 0x00},
			declared: "audio/mpeg",
			wantMIME: "audio/mpeg",
		},
		{
			name:     "reject svg masquerading as png",
			data:     []byte(`<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`),
			declared: "image/png",
			wantErr:  true,
		},
		{
			name:     "reject html payload",
			data:     []byte(`<!DOCTYPE html><html><body>XSS</body></html>`),
			declared: "image/jpeg",
			wantErr:  true,
		},
		{
			name:     "reject mime mismatch",
			data:     []byte{0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'},
			declared: "image/jpeg",
			wantErr:  true,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			res, err := ValidateMagicBytes(tc.data, tc.declared)
			if tc.wantErr {
				if err == nil {
					t.Fatalf("expected error, got nil (detected=%s)", res.DetectedMIME)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if res.DetectedMIME != tc.wantMIME {
				t.Fatalf("got MIME %q, want %q", res.DetectedMIME, tc.wantMIME)
			}
			if res.SHA256 == "" {
				t.Fatal("expected non-empty sha256")
			}
		})
	}
}
