package kinship

import "testing"

func TestAnalyzeKinshipGraph(t *testing.T) {
	clans := []ClanNode{
		{Slug: "simanjuntak", Name: "Simanjuntak", PuakSlugs: []string{"toba"}},
		{Slug: "siahaan", Name: "Siahaan", PuakSlugs: []string{"toba"}, ParentSlug: "simanjuntak"},
		{Slug: "hutagaol", Name: "Hutagaol", PuakSlugs: []string{"toba"}, ParentSlug: "simanjuntak"},
		{Slug: "ginting", Name: "Ginting", PuakSlugs: []string{"karo"}},
	}

	// Sibling rumpun via Simanjuntak
	sib, err := Analyze(clans, "siahaan", "hutagaol")
	if err != nil {
		t.Fatalf("unexpected err: %v", err)
	}
	if !sib.Connected || sib.RelationType != "sibling_rumpun" || sib.Distance != 2 || sib.CommonAncestor != "Simanjuntak" {
		t.Fatalf("unexpected sibling result: %+v", sib)
	}

	// Unconnected cross-puak clans
	diff, err := Analyze(clans, "siahaan", "ginting")
	if err != nil {
		t.Fatalf("unexpected err: %v", err)
	}
	if diff.Connected || diff.RelationType != "distinct_lineage" {
		t.Fatalf("expected distinct_lineage, got: %+v", diff)
	}
}
