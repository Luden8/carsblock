package budget

import (
	"cmp"
	"slices"
)

// Option is one variant of the route priced for comparison. The duty is left out:
// it depends on the car and the destination, so it is the same for every variant.
type Option struct {
	Name        string
	Lines       []Line
	Days        int
	Costs       Money // ours
	ClientExtra Money
	Margin      Money // meaningful only when the price is known
	// Cheapest and Fastest are set only when there is something to choose from.
	Cheapest, Fastest bool
}

// Compare prices the variants in the currency of the price, cheapest for us first.
// A price of zero means it is not known yet.
func Compare(variants []Tariff, price Money, rates Rates) []Option {
	options := []Option{}
	for _, variant := range variants {
		option := Option{Name: variant.Name, Lines: variant.Lines}
		ours, theirs := int64(0), int64(0)
		for _, line := range variant.Lines {
			option.Days += line.Days
			converted, ok := rates.Convert(line.Amount, price.Currency)
			if !ok {
				continue
			}
			if line.ByClient {
				theirs += converted.AmountMinor
			} else {
				ours += converted.AmountMinor
			}
		}
		option.Costs = Money{AmountMinor: ours, Currency: price.Currency}
		option.ClientExtra = Money{AmountMinor: theirs, Currency: price.Currency}
		option.Margin = Money{AmountMinor: price.AmountMinor - ours, Currency: price.Currency}
		options = append(options, option)
	}
	slices.SortStableFunc(options, func(a, b Option) int {
		return cmp.Or(cmp.Compare(a.Costs.AmountMinor, b.Costs.AmountMinor), cmp.Compare(a.Days, b.Days))
	})
	if len(options) < 2 {
		return options
	}
	options[0].Cheapest = true
	fastest := -1
	for i, option := range options {
		if option.Days > 0 && (fastest < 0 || option.Days < options[fastest].Days) {
			fastest = i
		}
	}
	if fastest >= 0 {
		options[fastest].Fastest = true
	}
	return options
}
