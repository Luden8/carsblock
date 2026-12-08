// Package places suggests route points while a user types.
package places

import (
	"strings"
	"unicode/utf8"

	"github.com/carsblock/api/internal/domain/place"
)

// Index is the search port. A commercial geocoder can implement it later.
type Index interface {
	// Search names results in lang ("ru", "ky" or "en"), Russian when unknown.
	Search(query, lang string, limit int) []place.Place
	ByID(id string) (place.Place, bool)
}

const (
	minQuery = 2
	maxQuery = 100
	limit    = 8
)

type Service struct{ index Index }

func NewService(index Index) *Service { return &Service{index: index} }

func (s *Service) Search(query, lang string) []place.Place {
	query = strings.TrimSpace(query)
	if length := utf8.RuneCountInString(query); length < minQuery || length > maxQuery {
		return []place.Place{}
	}
	return s.index.Search(query, lang, limit)
}

// Find returns the place behind an id stored with an order.
func (s *Service) Find(id string) (place.Place, bool) { return s.index.ByID(id) }
