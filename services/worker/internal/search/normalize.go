package search

import (
	"strings"
	"unicode"

	"golang.org/x/text/runes"
	"golang.org/x/text/transform"
	"golang.org/x/text/unicode/norm"
)

// NormalizeText strips diacritics (unaccent) and lowercases text for 'simple' tsvector & pg_trgm indexing.
func NormalizeText(input string) string {
	t := transform.Chain(norm.NFD, runes.Remove(runes.In(unicode.Mn)), norm.NFC)
	cleaned, _, err := transform.String(t, input)
	if err != nil {
		cleaned = input
	}
	return strings.TrimSpace(strings.ToLower(cleaned))
}

// BuildSearchBlob prepares weighted normalized parts for PostgreSQL setweight(to_tsvector('simple', ...)).
func BuildSearchBlob(title string, aliases []string, bodyPlain string) (string, string, string) {
	normTitle := NormalizeText(title)
	normAliases := NormalizeText(strings.Join(aliases, " "))
	normBody := NormalizeText(bodyPlain)
	return normTitle, normAliases, normBody
}
