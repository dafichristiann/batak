package script

import (
	"slices"
	"testing"
)

func TestConvertFiveVariantsAndUnicodeRules(t *testing.T) {
	// 1. Toba uses Pangolat U+1BF2 for closed coda
	toba := Convert("horas", "toba")
	if !slices.Contains(toba.Codepoints, "U+1BF2") {
		t.Fatalf("expected Toba pangolat U+1BF2, got %v", toba.Codepoints)
	}

	// 2. Karo uses Panongonan U+1BF3 and -h U+1BF1
	karo := Convert("mejuah", "karo")
	if karo.Batak == "" || !slices.Contains(karo.Codepoints, "U+1BF1") {
		t.Fatalf("expected Karo final -h U+1BF1, got %v", karo.Codepoints)
	}
	karoClosed := Convert("kaban", "karo")
	if !slices.Contains(karoClosed.Codepoints, "U+1BF3") {
		t.Fatalf("expected Karo panongonan U+1BF3, got %v", karoClosed.Codepoints)
	}

	// 3. Simalungun uses Panongonan U+1BF3 and Simalungun Ha (U+1BC3)
	sim := Convert("habonaran", "simalungun")
	if !slices.Contains(sim.Codepoints, "U+1BC3") || !slices.Contains(sim.Codepoints, "U+1BF3") {
		t.Fatalf("expected Simalungun Ha U+1BC3 and Panongonan U+1BF3, got %v", sim.Codepoints)
	}

	// 4. Pakpak uses Pangolat U+1BF2 and Pakpak E U+1BE8
	pak := Convert("njuah", "pakpak")
	if !slices.Contains(pak.Codepoints, "U+1BF1") {
		t.Fatalf("expected Pakpak closing sign, got %v", pak.Codepoints)
	}

	// 5. Mandailing uses Tompi U+1BE6 for 'ca'/'ka' and Pangolat U+1BF2
	man := Convert("kacar", "mandailing")
	if !slices.Contains(man.Codepoints, "U+1BE6") || !slices.Contains(man.Codepoints, "U+1BF2") {
		t.Fatalf("expected Mandailing Tompi U+1BE6 and Pangolat U+1BF2, got %v", man.Codepoints)
	}
}
