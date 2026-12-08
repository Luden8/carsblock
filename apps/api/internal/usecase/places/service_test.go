package places_test

import (
	"strings"
	"testing"

	"github.com/carsblock/api/internal/domain/place"
	"github.com/carsblock/api/internal/usecase/places"
)

type spy struct{ queries []string }

func (s *spy) ByID(string) (place.Place, bool) { return place.Place{}, false }

func (s *spy) Search(query, _ string, _ int) []place.Place {
	s.queries = append(s.queries, query)
	return []place.Place{{ID: "1"}}
}

func TestShortAndHugeQueriesNeverReachTheIndex(t *testing.T) {
	index := &spy{}
	service := places.NewService(index)
	for _, query := range []string{"", " ", "б", strings.Repeat("a", 101)} {
		if got := service.Search(query, "ru"); got == nil || len(got) != 0 {
			t.Errorf("%q: %v", query, got)
		}
	}
	if len(service.Search("  Ош ", "ru")) != 1 || len(index.queries) != 1 || index.queries[0] != "Ош" {
		t.Errorf("queries: %q", index.queries)
	}
}
