// Package place is a point a car can be shipped from or to.
package place

type Place struct {
	ID          string
	Name        string
	CountryCode string // ISO 3166-1 alpha-2
	Lat, Lon    float64
}
