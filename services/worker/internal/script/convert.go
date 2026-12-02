package script

import (
	"fmt"
	"strings"
	"unicode"
)

type Variant string

const (
	VariantToba       Variant = "toba"
	VariantKaro       Variant = "karo"
	VariantSimalungun Variant = "simalungun"
	VariantPakpak     Variant = "pakpak"
	VariantMandailing Variant = "mandailing"
)

type ConvertResult struct {
	Variant    string   `json:"variant"`
	Input      string   `json:"input"`
	Batak      string   `json:"batak"`
	Codepoints []string `json:"codepoints"`
	KillerUsed string   `json:"killerUsed"`
	Notes      string   `json:"notes"`
}

func killerRune(v Variant) (rune, string) {
	if v == VariantKaro || v == VariantSimalungun {
		return '\u1BF3', "Panongonan (U+1BF3)"
	}
	return '\u1BF2', "Pangolat (U+1BF2)"
}

func baseA(v Variant) rune {
	if v == VariantSimalungun {
		return '\u1BC1'
	}
	return '\u1BC0'
}

func consonantRunes(cons string, v Variant) []rune {
	switch cons {
	case "h":
		switch v {
		case VariantSimalungun:
			return []rune{'\u1BC3'}
		case VariantMandailing:
			return []rune{'\u1BC4'}
		default:
			return []rune{'\u1BC2'}
		}
	case "k":
		switch v {
		case VariantMandailing:
			return []rune{'\u1BC4', '\u1BE6'} // Ha + Tompi
		case VariantSimalungun:
			return []rune{'\u1BC3'}
		default:
			return []rune{'\u1BC2'}
		}
	case "b":
		if v == VariantKaro {
			return []rune{'\u1BC6'}
		}
		return []rune{'\u1BC5'}
	case "p":
		if v == VariantSimalungun {
			return []rune{'\u1BC8'}
		}
		return []rune{'\u1BC7'}
	case "f", "v":
		if v == VariantMandailing {
			return []rune{'\u1BC7', '\u1BE6'} // Pa + Tompi
		}
		return []rune{'\u1BC7'}
	case "n":
		if v == VariantMandailing {
			return []rune{'\u1BCA'}
		}
		return []rune{'\u1BC9'}
	case "w":
		switch v {
		case VariantPakpak:
			return []rune{'\u1BCD'}
		case VariantKaro, VariantSimalungun:
			return []rune{'\u1BCC'}
		default:
			return []rune{'\u1BCB'}
		}
	case "g":
		if v == VariantSimalungun {
			return []rune{'\u1BCF'}
		}
		return []rune{'\u1BCE'}
	case "j":
		return []rune{'\u1BD0'}
	case "d":
		return []rune{'\u1BD1'}
	case "r":
		if v == VariantSimalungun {
			return []rune{'\u1BD3'}
		}
		return []rune{'\u1BD2'}
	case "m":
		if v == VariantSimalungun {
			return []rune{'\u1BD5'}
		}
		return []rune{'\u1BD4'}
	case "t":
		if v == VariantToba || v == VariantMandailing {
			return []rune{'\u1BD6'}
		}
		return []rune{'\u1BD7'}
	case "s":
		switch v {
		case VariantSimalungun:
			return []rune{'\u1BD9'}
		case VariantMandailing:
			return []rune{'\u1BDA'}
		default:
			return []rune{'\u1BD8'}
		}
	case "c":
		if v == VariantKaro {
			return []rune{'\u1BE1'}
		}
		if v == VariantMandailing {
			return []rune{'\u1BDA', '\u1BE6'} // Sa + Tompi
		}
		return []rune{'\u1BD8'}
	case "y":
		if v == VariantSimalungun {
			return []rune{'\u1BDC'}
		}
		return []rune{'\u1BDB'}
	case "ng":
		return []rune{'\u1BDD'}
	case "l":
		if v == VariantSimalungun {
			return []rune{'\u1BDF'}
		}
		return []rune{'\u1BDE'}
	case "ny":
		return []rune{'\u1BE0'}
	case "nd":
		if v == VariantKaro {
			return []rune{'\u1BE2'}
		}
		return []rune{'\u1BC9', '\u1BD1'}
	case "mb":
		if v == VariantKaro {
			return []rune{'\u1BE3'}
		}
		return []rune{'\u1BD4', '\u1BC5'}
	default:
		return nil
	}
}

func vowelSign(vow rune, v Variant) []rune {
	switch vow {
	case 'a':
		return nil
	case 'i':
		if v == VariantKaro {
			return []rune{'\u1BEB'}
		}
		return []rune{'\u1BEA'}
	case 'u':
		if v == VariantSimalungun {
			return []rune{'\u1BEF'}
		}
		return []rune{'\u1BEE'}
	case 'e':
		if v == VariantPakpak {
			return []rune{'\u1BE8'}
		}
		return []rune{'\u1BE9'}
	case 'o':
		if v == VariantKaro {
			return []rune{'\u1BED'}
		}
		return []rune{'\u1BEC'}
	default:
		return nil
	}
}

func isVowel(r rune) bool {
	return r == 'a' || r == 'i' || r == 'u' || r == 'e' || r == 'o'
}

func matchOnset(runes []rune, i int, v Variant) (string, int) {
	if i >= len(runes) {
		return "", 0
	}
	if i+1 < len(runes) {
		pair := string([]rune{runes[i], runes[i+1]})
		switch pair {
		case "ng", "ny":
			return pair, 2
		case "nd", "mb":
			if v == VariantKaro {
				return pair, 2
			}
		}
	}
	c := string(runes[i])
	if consonantRunes(c, v) != nil {
		return c, 1
	}
	return "", 0
}

// Convert converts Latin text into Unicode Surat Batak in logical backing order
// across all 5 cultural variants (toba, karo, simalungun, pakpak, mandailing).
func Convert(input string, variantRaw string) ConvertResult {
	v := Variant(strings.ToLower(strings.TrimSpace(variantRaw)))
	switch v {
	case VariantToba, VariantKaro, VariantSimalungun, VariantPakpak, VariantMandailing:
	default:
		v = VariantToba
	}

	killer, killerName := killerRune(v)
	lower := strings.ToLower(strings.TrimSpace(input))
	runes := []rune(lower)
	var out []rune

	i := 0
	for i < len(runes) {
		ch := runes[i]
		if unicode.IsSpace(ch) || ch == '-' {
			out = append(out, ' ')
			i++
			continue
		}
		if !unicode.IsLetter(ch) {
			out = append(out, ch)
			i++
			continue
		}

		// Independent vowel at syllable start
		if isVowel(ch) {
			switch ch {
			case 'i':
				out = append(out, '\u1BE4')
			case 'u':
				out = append(out, '\u1BE5')
			case 'a':
				out = append(out, baseA(v))
			default:
				out = append(out, baseA(v))
				out = append(out, vowelSign(ch, v)...)
			}
			i++
			continue
		}

		onset, step := matchOnset(runes, i, v)
		if step == 0 {
			i++
			continue
		}

		// Standalone closing -ng or -h before non-vowel
		if onset == "ng" && (i+step >= len(runes) || !isVowel(runes[i+step])) {
			out = append(out, '\u1BF0') // BATAK CONSONANT SIGN NG
			i += step
			continue
		}
		if onset == "h" && (i+step >= len(runes) || !isVowel(runes[i+step])) && (v == VariantKaro || v == VariantPakpak || v == VariantSimalungun) {
			out = append(out, '\u1BF1') // BATAK CONSONANT SIGN H
			i += step
			continue
		}

		out = append(out, consonantRunes(onset, v)...)
		i += step

		if i < len(runes) && isVowel(runes[i]) {
			vow := runes[i]
			out = append(out, vowelSign(vow, v)...)
			i++
		} else {
			// Closed coda without following vowel requires killer (pangolat/panongonan) in logical order
			out = append(out, killer)
		}
	}

	var cps []string
	for _, r := range out {
		if r == ' ' {
			continue
		}
		cps = append(cps, fmt.Sprintf("U+%04X", r))
	}

	notes := "Urutan logis Unicode: konsonan -> anak ni surat vokal -> " + killerName
	if v == VariantMandailing {
		notes += " · Mendukung Tompi (U+1BE6) untuk bunyi Ka/Ca/Fa."
	}

	return ConvertResult{
		Variant:    string(v),
		Input:      input,
		Batak:      string(out),
		Codepoints: cps,
		KillerUsed: killerName,
		Notes:      notes,
	}
}
