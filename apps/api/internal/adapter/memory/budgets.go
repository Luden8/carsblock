package memory

import (
	"cmp"
	"context"
	"maps"
	"slices"
	"sync"

	"github.com/carsblock/api/internal/domain/budget"
)

type Budgets struct {
	mu      sync.RWMutex
	plans   map[[2]string]budget.Plan   // tenant, order
	tariffs map[[4]string]budget.Tariff // tenant, from, to, name
	rates   map[string]budget.Rates
}

func NewBudgets() *Budgets {
	return &Budgets{plans: map[[2]string]budget.Plan{}, tariffs: map[[4]string]budget.Tariff{}, rates: map[string]budget.Rates{}}
}

// copied keeps callers from changing what is stored.
func copied(p budget.Plan) budget.Plan {
	p.Lines = append([]budget.Line{}, p.Lines...)
	if p.DutyOverride != nil {
		override := *p.DutyOverride
		p.DutyOverride = &override
	}
	return p
}

func (b *Budgets) Plan(_ context.Context, tenantID, orderID string) (budget.Plan, bool, error) {
	b.mu.RLock()
	defer b.mu.RUnlock()
	plan, ok := b.plans[[2]string{tenantID, orderID}]
	if !ok {
		return budget.Plan{}, false, nil
	}
	return copied(plan), true, nil
}

func (b *Budgets) SavePlan(_ context.Context, tenantID, orderID string, plan budget.Plan) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.plans[[2]string{tenantID, orderID}] = copied(plan)
	return nil
}

func (b *Budgets) Tariffs(_ context.Context, tenantID string) ([]budget.Tariff, error) {
	b.mu.RLock()
	defer b.mu.RUnlock()
	result := []budget.Tariff{}
	for key, tariff := range b.tariffs {
		if key[0] == tenantID {
			tariff.Lines = slices.Clone(tariff.Lines)
			result = append(result, tariff)
		}
	}
	slices.SortFunc(result, func(x, y budget.Tariff) int {
		return cmp.Or(cmp.Compare(x.From, y.From), cmp.Compare(x.To, y.To), cmp.Compare(x.Name, y.Name))
	})
	return result, nil
}

func (b *Budgets) SaveTariff(_ context.Context, tenantID string, tariff budget.Tariff) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	tariff.Lines = slices.Clone(tariff.Lines)
	b.tariffs[[4]string{tenantID, tariff.From, tariff.To, tariff.Name}] = tariff
	return nil
}

func (b *Budgets) DeleteTariff(_ context.Context, tenantID, from, to, name string) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	delete(b.tariffs, [4]string{tenantID, from, to, name})
	return nil
}

func (b *Budgets) Rates(_ context.Context, tenantID string) (budget.Rates, bool, error) {
	b.mu.RLock()
	defer b.mu.RUnlock()
	rates, ok := b.rates[tenantID]
	return maps.Clone(rates), ok, nil
}

func (b *Budgets) SaveRates(_ context.Context, tenantID string, rates budget.Rates) error {
	b.mu.Lock()
	defer b.mu.Unlock()
	b.rates[tenantID] = maps.Clone(rates)
	return nil
}
