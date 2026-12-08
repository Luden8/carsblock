// Package geonames searches a city dictionary built into the binary.
// Data: GeoNames (https://www.geonames.org), CC BY 4.0. Rebuild with tools/geonames/build.py.
package geonames

import (
	"bufio"
	_ "embed"
	"fmt"
	"slices"
	"strconv"
	"strings"
	"unicode"

	"github.com/carsblock/api/internal/domain/place"
)

//go:embed cities.tsv
var data string

type entry struct {
	place  place.Place // Name is Russian
	en, ky string
	// Normalized names: primary ones (Russian, English, Kyrgyz) and other Russian spellings.
	names, aliases []string
}

// Countries the product sells in first: CIS, Caucasus and the Middle East.
var mainMarkets = map[string]bool{
	"KG": true, "KZ": true, "UZ": true, "TJ": true, "TM": true, "RU": true, "BY": true, "AM": true,
	"AZ": true, "GE": true, "MD": true, "AE": true, "SA": true, "QA": true, "KW": true, "BH": true,
	"OM": true, "IQ": true, "JO": true, "IR": true, "TR": true,
}

// Index keeps main markets first, each group ordered by population.
type Index struct {
	entries []entry
	byID    map[string]place.Place
}

func Load() (*Index, error) {
	index := &Index{}
	scanner := bufio.NewScanner(strings.NewReader(data))
	for scanner.Scan() {
		f := strings.Split(scanner.Text(), "\t")
		if len(f) != 9 {
			return nil, fmt.Errorf("cities.tsv line %d: %d columns", len(index.entries)+1, len(f))
		}
		lat, latErr := strconv.ParseFloat(f[4], 64)
		lon, lonErr := strconv.ParseFloat(f[5], 64)
		if latErr != nil || lonErr != nil {
			return nil, fmt.Errorf("cities.tsv line %d: bad coordinates", len(index.entries)+1)
		}
		e := entry{
			place: place.Place{ID: f[0], Name: f[1], CountryCode: f[3], Lat: lat, Lon: lon},
			en:    f[2],
			ky:    f[8],
			names: []string{normalize(f[1]), normalize(f[2])},
		}
		if e.ky != "" {
			e.names = append(e.names, normalize(e.ky))
		}
		if f[7] != "" {
			for _, alias := range strings.Split(f[7], "|") {
				e.aliases = append(e.aliases, normalize(alias))
			}
		}
		index.entries = append(index.entries, e)
	}
	// The file is sorted by population, a stable sort keeps that order inside each group.
	slices.SortStableFunc(index.entries, func(a, b entry) int {
		return marketRank(a) - marketRank(b)
	})
	index.byID = make(map[string]place.Place, len(index.entries))
	for _, e := range index.entries {
		index.byID[e.place.ID] = e.place
	}
	return index, scanner.Err()
}

func marketRank(e entry) int {
	if mainMarkets[e.place.CountryCode] {
		return 0
	}
	return 1
}

// normalize makes "Санкт-Петербург" and "санкт петербург", "Орёл" and "орел" equal.
func normalize(s string) string {
	words := strings.FieldsFunc(strings.ToLower(s), func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r)
	})
	return strings.ReplaceAll(strings.Join(words, " "), "ё", "е")
}

// Match quality, best first.
const (
	exact = iota
	prefix
	aliasPrefix
	wordPrefix
	none
)

func rank(e entry, query string) int {
	best := none
	check := func(names []string, onPrefix int) {
		for _, name := range names {
			switch {
			case name == query:
				best = min(best, exact)
			case strings.HasPrefix(name, query):
				best = min(best, onPrefix)
			case strings.Contains(name, " "+query):
				best = min(best, wordPrefix)
			}
		}
	}
	check(e.names, prefix)
	check(e.aliases, aliasPrefix)
	return best
}

func (e entry) in(lang string) place.Place {
	found := e.place
	switch {
	case lang == "en":
		found.Name = e.en
	case lang == "ky" && e.ky != "":
		found.Name = e.ky
	}
	return found
}

// ByID finds a place picked earlier. Its name is Russian.
func (i *Index) ByID(id string) (place.Place, bool) {
	found, ok := i.byID[id]
	return found, ok
}

func (i *Index) Search(query, lang string, limit int) []place.Place {
	result := []place.Place{}
	query = normalize(query)
	if query == "" {
		return result
	}
	var buckets [none][]place.Place
	for _, e := range i.entries {
		if r := rank(e, query); r < none && len(buckets[r]) < limit {
			buckets[r] = append(buckets[r], e.in(lang))
		}
	}
	for _, bucket := range buckets {
		result = append(result, bucket...)
	}
	return result[:min(len(result), limit)]
}
