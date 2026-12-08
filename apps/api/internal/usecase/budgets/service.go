// Package budgets forecasts the costs of an order and keeps the company's tariffs.
package budgets

import (
	"context"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/domain/place"
)

// Repository is the storage port. Every method is scoped by tenant.
type Repository interface {
	// Plan reports false until somebody saves one.
	Plan(ctx context.Context, tenantID, orderID string) (budget.Plan, bool, error)
	SavePlan(ctx context.Context, tenantID, orderID string, plan budget.Plan) error
	// Tariffs is ordered by countries, then by name.
	Tariffs(ctx context.Context, tenantID string) ([]budget.Tariff, error)
	// SaveTariff replaces the tariff of the same two countries and name.
	SaveTariff(ctx context.Context, tenantID string, tariff budget.Tariff) error
	DeleteTariff(ctx context.Context, tenantID, from, to, name string) error
	// Rates reports false until the company sets its own.
	Rates(ctx context.Context, tenantID string) (budget.Rates, bool, error)
	SaveRates(ctx context.Context, tenantID string, rates budget.Rates) error
}

// Orders returns an order only to somebody who may see it.
type Orders interface {
	Get(ctx context.Context, actor access.Actor, id string) (order.Order, error)
}

type Places interface {
	Find(id string) (place.Place, bool)
}

type Service struct {
	repo   Repository
	orders Orders
	places Places
	now    func() time.Time
}

func NewService(repo Repository, orders Orders, places Places, now func() time.Time) *Service {
	return &Service{repo: repo, orders: orders, places: places, now: now}
}

type View struct {
	Plan budget.Plan
	// Saved is false while the lines still come from a tariff.
	Saved    bool
	Route    budget.Route
	Forecast budget.Forecast
	// Options are the company's variants for this route, cheapest first.
	Options []budget.Option
}

type Settings struct {
	Tariffs      []budget.Tariff
	Rates        budget.Rates
	DefaultRates bool
}

func (s *Service) Budget(ctx context.Context, actor access.Actor, orderID string) (View, error) {
	o, err := s.order(ctx, actor, orderID)
	if err != nil {
		return View{}, err
	}
	route := budget.Route{From: s.country(o.OriginPlaceID), To: s.country(o.DestinationPlaceID)}
	rates, _, err := s.rates(ctx, actor.CompanyID)
	if err != nil {
		return View{}, err
	}
	options, err := s.options(ctx, actor.CompanyID, route, o.Price, rates)
	if err != nil {
		return View{}, err
	}
	plan, saved, err := s.repo.Plan(ctx, actor.CompanyID, o.ID)
	if err != nil {
		return View{}, err
	}
	if !saved {
		plan = budget.Plan{Lines: []budget.Line{}}
		if len(options) > 0 {
			plan.Lines = options[0].Lines
		}
	}
	return View{
		Plan: plan, Saved: saved, Route: route, Options: options,
		Forecast: budget.Estimate(plan, o.Price, route, rates, s.now()),
	}, nil
}

// Compare prices the variants of a route before there is an order.
func (s *Service) Compare(ctx context.Context, actor access.Actor, route budget.Route, price budget.Money) ([]budget.Option, error) {
	if !actor.Can(access.ManageBudgets) {
		return nil, access.ErrForbidden
	}
	rates, _, err := s.rates(ctx, actor.CompanyID)
	if err != nil {
		return nil, err
	}
	return s.options(ctx, actor.CompanyID, route, price, rates)
}

func (s *Service) options(ctx context.Context, tenantID string, route budget.Route, price budget.Money, rates budget.Rates) ([]budget.Option, error) {
	tariffs, err := s.repo.Tariffs(ctx, tenantID)
	if err != nil {
		return nil, err
	}
	variants := []budget.Tariff{}
	for _, tariff := range tariffs {
		if tariff.From == route.From && tariff.To == route.To {
			variants = append(variants, tariff)
		}
	}
	return budget.Compare(variants, price, rates), nil
}

func (s *Service) Save(ctx context.Context, actor access.Actor, orderID string, plan budget.Plan) (View, error) {
	o, err := s.order(ctx, actor, orderID)
	if err != nil {
		return View{}, err
	}
	plan, err = plan.Validated()
	if err != nil {
		return View{}, err
	}
	if err := s.repo.SavePlan(ctx, actor.CompanyID, o.ID, plan); err != nil {
		return View{}, err
	}
	return s.Budget(ctx, actor, o.ID)
}

// Settings and the two methods below are the owner's: a tariff changes every forecast.
func (s *Service) Settings(ctx context.Context, actor access.Actor) (Settings, error) {
	if !actor.Can(access.ManageMembers) {
		return Settings{}, access.ErrForbidden
	}
	tariffs, err := s.repo.Tariffs(ctx, actor.CompanyID)
	if err != nil {
		return Settings{}, err
	}
	rates, defaults, err := s.rates(ctx, actor.CompanyID)
	return Settings{Tariffs: tariffs, Rates: rates, DefaultRates: defaults}, err
}

// SaveTariff removes the tariff when it has no lines.
func (s *Service) SaveTariff(ctx context.Context, actor access.Actor, tariff budget.Tariff) error {
	if !actor.Can(access.ManageMembers) {
		return access.ErrForbidden
	}
	tariff, err := tariff.Validated()
	if err != nil {
		return err
	}
	if len(tariff.Lines) == 0 {
		return s.repo.DeleteTariff(ctx, actor.CompanyID, tariff.From, tariff.To, tariff.Name)
	}
	return s.repo.SaveTariff(ctx, actor.CompanyID, tariff)
}

func (s *Service) SaveRates(ctx context.Context, actor access.Actor, rates budget.Rates) error {
	if !actor.Can(access.ManageMembers) {
		return access.ErrForbidden
	}
	rates, err := rates.Validated()
	if err != nil {
		return err
	}
	return s.repo.SaveRates(ctx, actor.CompanyID, rates)
}

// order checks the right to budgets before looking anything up.
func (s *Service) order(ctx context.Context, actor access.Actor, id string) (order.Order, error) {
	if !actor.Can(access.ManageBudgets) {
		return order.Order{}, access.ErrForbidden
	}
	return s.orders.Get(ctx, actor, id)
}

func (s *Service) rates(ctx context.Context, tenantID string) (budget.Rates, bool, error) {
	rates, own, err := s.repo.Rates(ctx, tenantID)
	if err != nil || own {
		return rates, false, err
	}
	return budget.DefaultRates(), true, nil
}

func (s *Service) country(placeID string) string {
	found, ok := s.places.Find(placeID)
	if !ok {
		return ""
	}
	return found.CountryCode
}
