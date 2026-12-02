package search

import "testing"

func TestNormalizeText(t *testing.T) {
	got := NormalizeText("  Pĕnĕngĕn · Sisingamangaradja XII  ")
	want := "penengen · sisingamangaradja xii"
	if got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}
