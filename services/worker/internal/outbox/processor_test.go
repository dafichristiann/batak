package outbox

import (
	"testing"
	"time"
)

func TestComputeBackoff(t *testing.T) {
	cases := []struct {
		attempts int
		want     time.Duration
	}{
		{0, 10 * time.Second},
		{1, 10 * time.Second},
		{2, 20 * time.Second},
		{3, 40 * time.Second},
		{5, 160 * time.Second},
		{10, 640 * time.Second},
	}

	for _, tc := range cases {
		if got := ComputeBackoff(tc.attempts); got != tc.want {
			t.Fatalf("ComputeBackoff(%d) = %v, want %v", tc.attempts, got, tc.want)
		}
	}
}
