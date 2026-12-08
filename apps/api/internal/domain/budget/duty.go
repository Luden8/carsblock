// Package budget forecasts what a transport will cost.
package budget

import (
	"errors"
	"time"
)

var (
	ErrNeedVehicle = errors.New("vehicle data is not enough to calculate the duty")
	ErrElectric    = errors.New("electric vehicles are not calculated")
)

// Vehicle is what customs looks at.
type Vehicle struct {
	// Value is the customs value; it matters only for cars up to three years old.
	Value    Money
	EngineCC int
	Year     int
	Month    int // 0 when unknown
	Electric bool
}

type Age string

const (
	UpToThree   Age = "up_to_3"
	ThreeToFive Age = "3_to_5"
	OverFive    Age = "over_5"
)

// Duty is the single rate an individual pays for a car for personal use.
type Duty struct {
	EURMinor int64
	Age      Age
	// Percent of the value, only for UpToThree.
	Percent int
	// CentsPerCC is the euro rate per cm3 (the minimum one for UpToThree).
	CentsPerCC int64
}

// Rates of EEC Council Decision No. 107 of 20.12.2017, appendix 2, table 2,
// as in force from 18.04.2026: https://www.alta.ru/tamdoc/17sr0107/
var newCars = []struct {
	upToEUR    int64
	percent    int
	centsPerCC int64
}{
	{8_500, 54, 250}, {16_700, 48, 350}, {42_300, 48, 550},
	{84_500, 48, 750}, {169_000, 48, 1500}, {0, 48, 2000},
}

var usedCars = []struct {
	upToCC                int
	threeToFive, overFive int64 // euro cents per cm3
}{
	{1000, 150, 300}, {1500, 170, 320}, {1800, 250, 350},
	{2300, 270, 480}, {3000, 300, 500}, {0, 360, 570},
}

// released follows EEC Board Decision No. 74: with only the year known the car is
// taken as made on 1 July, with the month on the 15th.
func (v Vehicle) released() time.Time {
	if v.Month == 0 {
		return time.Date(v.Year, time.July, 1, 0, 0, 0, 0, time.UTC)
	}
	return time.Date(v.Year, time.Month(v.Month), 15, 0, 0, 0, 0, time.UTC)
}

// CalculateDuty takes the value already converted to euro cents.
func CalculateDuty(v Vehicle, valueEURMinor int64, on time.Time) (Duty, error) {
	if v.Electric {
		return Duty{}, ErrElectric
	}
	if v.Year == 0 || v.EngineCC <= 0 {
		return Duty{}, ErrNeedVehicle
	}
	released, cc := v.released(), int64(v.EngineCC)

	if !on.After(released.AddDate(3, 0, 0)) {
		if valueEURMinor <= 0 {
			return Duty{}, ErrNeedVehicle
		}
		for _, bracket := range newCars {
			if bracket.upToEUR == 0 || valueEURMinor <= bracket.upToEUR*100 {
				amount := max((valueEURMinor*int64(bracket.percent)+50)/100, bracket.centsPerCC*cc)
				return Duty{EURMinor: amount, Age: UpToThree, Percent: bracket.percent, CentsPerCC: bracket.centsPerCC}, nil
			}
		}
	}

	age := ThreeToFive
	if on.After(released.AddDate(5, 0, 0)) {
		age = OverFive
	}
	for _, bracket := range usedCars {
		if bracket.upToCC == 0 || v.EngineCC <= bracket.upToCC {
			rate := bracket.threeToFive
			if age == OverFive {
				rate = bracket.overFive
			}
			return Duty{EURMinor: rate * cc, Age: age, CentsPerCC: rate}, nil
		}
	}
	return Duty{}, ErrNeedVehicle
}
