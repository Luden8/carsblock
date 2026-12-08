package geonames_test

import (
	"testing"

	"github.com/carsblock/api/internal/adapter/geonames"
)

func TestSearch(t *testing.T) {
	index, err := geonames.Load()
	if err != nil {
		t.Fatal(err)
	}
	cases := []struct{ query, first, country string }{
		{"бишк", "Бишкек", "KG"},
		{"БИШКЕК", "Бишкек", "KG"},
		{"dubai", "Дубай", "AE"},
		{"санкт петербург", "Санкт-Петербург", "RU"},
		{"ош", "Ош", "KG"}, // точное совпадение важнее более крупных «Ош…»
		{"хоргос", "Хоргос", "KZ"},
		{"джебель али", "Джебель-Али (порт)", "AE"},
		{"али порт", "Джебель-Али (порт)", "AE"}, // начало любого слова
		{"бусан", "Пусан", "KR"},                 // второе русское название
		{"орел", "Орёл", "RU"},                   // е вместо ё
	}
	for _, tc := range cases {
		got := index.Search(tc.query, "ru", 5)
		if len(got) == 0 || got[0].Name != tc.first || got[0].CountryCode != tc.country {
			t.Errorf("%q: got %+v, want %s (%s)", tc.query, got, tc.first, tc.country)
		}
	}
}

func TestSearchLimitsAndMisses(t *testing.T) {
	index, _ := geonames.Load()
	if got := index.Search("а", "ru", 3); len(got) != 3 {
		t.Errorf("limit: %d", len(got))
	}
	if got := index.Search("йцукенгш", "ru", 5); got == nil || len(got) != 0 {
		t.Errorf("want empty non-nil, got %#v", got)
	}
	first := index.Search("бишкек", "ru", 1)[0]
	if first.ID == "" || first.Lat < 42 || first.Lat > 43 || first.Lon < 74 || first.Lon > 75 {
		t.Errorf("coordinates: %+v", first)
	}
}

func TestMainMarketsComeFirst(t *testing.T) {
	index, _ := geonames.Load()
	// Александрия и Алжир крупнее, но продукт продаётся в СНГ и на Ближнем Востоке.
	if got := index.Search("ал", "ru", 3); got[0].Name != "Алматы" {
		t.Errorf("got %+v", got)
	}
	// Остальной мир не пропадает.
	if got := index.Search("алжир", "ru", 3); len(got) == 0 || got[0].CountryCode != "DZ" {
		t.Errorf("got %+v", got)
	}
}

func TestNamesFollowTheLanguage(t *testing.T) {
	index, _ := geonames.Load()
	for lang, want := range map[string]string{"ru": "Дубай", "en": "Dubai", "xx": "Дубай"} {
		if got := index.Search("dubai", lang, 1); got[0].Name != want {
			t.Errorf("%s: %s", lang, got[0].Name)
		}
	}
	// Киргизское название, а где его нет — русское.
	if got := index.Search("bishkek", "ky", 1); got[0].Name != "Бишкек" {
		t.Errorf("ky: %s", got[0].Name)
	}
}
