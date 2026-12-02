package kinship

import "fmt"

type ClanNode struct {
	Slug       string   `json:"slug"`
	Name       string   `json:"name"`
	PuakSlugs  []string `json:"puakSlugs"`
	ParentSlug string   `json:"parentSlug,omitempty"`
}

type CheckResult struct {
	FromSlug       string   `json:"fromSlug"`
	ToSlug         string   `json:"toSlug"`
	FromName       string   `json:"fromName"`
	ToName         string   `json:"toName"`
	Connected      bool     `json:"connected"`
	RelationType   string   `json:"relationType"`
	Distance       int      `json:"distance"`
	CommonAncestor string   `json:"commonAncestor,omitempty"`
	Path           []string `json:"path"`
	SharedPuak     []string `json:"sharedPuak"`
	Summary        string   `json:"summary"`
	Advisory       string   `json:"advisory"`
}

const CulturalAdvisory = "Penelusuran ini bersumber dari graf relasi historis tercatat. Untuk penentuan tutur adat (Dongan Tubu, Hula-hula/Kalimbubu/Tondong/Mora, atau Boru/Anak Beru), tetap lakukan validasi dengan tetua adat/narasumber setempat."

// Analyze computes shortest genealogical path and shared cultural lineage between two clans.
func Analyze(clans []ClanNode, fromSlug, toSlug string) (CheckResult, error) {
	bySlug := make(map[string]ClanNode, len(clans))
	adj := make(map[string][]string, len(clans))

	for _, c := range clans {
		bySlug[c.Slug] = c
	}
	from, ok1 := bySlug[fromSlug]
	to, ok2 := bySlug[toSlug]
	if !ok1 || !ok2 {
		return CheckResult{}, fmt.Errorf("clan slug not found: from=%s to=%s", fromSlug, toSlug)
	}

	sharedPuak := intersect(from.PuakSlugs, to.PuakSlugs)

	if fromSlug == toSlug {
		return CheckResult{
			FromSlug:     from.Slug,
			ToSlug:       to.Slug,
			FromName:     from.Name,
			ToName:       to.Name,
			Connected:    true,
			RelationType: "same_clan",
			Distance:     0,
			Path:         []string{from.Name},
			SharedPuak:   sharedPuak,
			Summary:      fmt.Sprintf("%s dan %s merupakan satu marga/merga yang sama (Dongan Sabutuha / Senina).", from.Name, to.Name),
			Advisory:     CulturalAdvisory,
		}, nil
	}

	for _, c := range clans {
		if c.ParentSlug != "" {
			if _, ok := bySlug[c.ParentSlug]; ok {
				adj[c.Slug] = append(adj[c.Slug], c.ParentSlug)
				adj[c.ParentSlug] = append(adj[c.ParentSlug], c.Slug)
			}
		}
	}

	// BFS shortest path over recorded tree edges
	queue := []string{fromSlug}
	parentOf := map[string]string{fromSlug: ""}
	found := false

	for len(queue) > 0 {
		curr := queue[0]
		queue = queue[1:]
		if curr == toSlug {
			found = true
			break
		}
		for _, nxt := range adj[curr] {
			if _, seen := parentOf[nxt]; !seen {
				parentOf[nxt] = curr
				queue = append(queue, nxt)
			}
		}
	}

	if !found {
		summary := fmt.Sprintf("Tidak ada tautan induk-cabang langsung tercatat antara %s dan %s dalam basis data historis saat ini.", from.Name, to.Name)
		if len(sharedPuak) > 0 {
			summary = fmt.Sprintf("%s dan %s berada pada wilayah puak yang sama (%v), namun berada pada garis induk berlainan (berpotensi menjalin relasi Hula-hula / Boru sesuai riwayat perkawinan keluarga).", from.Name, to.Name, sharedPuak)
		}
		return CheckResult{
			FromSlug:     from.Slug,
			ToSlug:       to.Slug,
			FromName:     from.Name,
			ToName:       to.Name,
			Connected:    false,
			RelationType: "distinct_lineage",
			Distance:     -1,
			Path:         []string{},
			SharedPuak:   sharedPuak,
			Summary:      summary,
			Advisory:     CulturalAdvisory,
		}, nil
	}

	// Reconstruct path
	var slugPath []string
	for cur := toSlug; cur != ""; cur = parentOf[cur] {
		slugPath = append([]string{cur}, slugPath...)
	}
	var namePath []string
	for _, s := range slugPath {
		namePath = append(namePath, bySlug[s].Name)
	}

	distance := len(slugPath) - 1
	relType := "extended_kin"
	common := ""
	switch {
	case from.ParentSlug == to.Slug || to.ParentSlug == from.Slug:
		relType = "direct_lineage"
		if to.ParentSlug == from.Slug {
			common = from.Name
		} else {
			common = to.Name
		}
	case from.ParentSlug != "" && from.ParentSlug == to.ParentSlug:
		relType = "sibling_rumpun"
		common = bySlug[from.ParentSlug].Name
	default:
		if len(slugPath) >= 2 {
			common = namePath[len(namePath)/2]
		}
	}

	summary := fmt.Sprintf("%s dan %s terhubung dalam graf silsilah historis (%d langkah).", from.Name, to.Name, distance)
	if common != "" {
		summary = fmt.Sprintf("%s dan %s terhubung pada garis rumpun %s (%d langkah).", from.Name, to.Name, common, distance)
	}

	return CheckResult{
		FromSlug:       from.Slug,
		ToSlug:         to.Slug,
		FromName:       from.Name,
		ToName:         to.Name,
		Connected:      true,
		RelationType:   relType,
		Distance:       distance,
		CommonAncestor: common,
		Path:           namePath,
		SharedPuak:     sharedPuak,
		Summary:        summary,
		Advisory:       CulturalAdvisory,
	}, nil
}

func intersect(a, b []string) []string {
	var out []string
	for _, x := range a {
		for _, y := range b {
			if x == y {
				out = append(out, x)
				break
			}
		}
	}
	return out
}
