// Package orders holds the application scenarios for transport orders.
package orders

import (
	"context"
	"errors"
	"slices"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/google/uuid"
)

// Filter narrows a list. Empty fields mean "any".
type Filter struct {
	Status   order.Status
	DriverID string
}

// Repository is the storage port. Every method is scoped by tenant.
type Repository interface {
	// Create stores the order and assigns the next number within its tenant.
	Create(ctx context.Context, o order.Order) (order.Order, error)
	Get(ctx context.Context, tenantID, id string) (order.Order, error)
	// List returns newest first.
	List(ctx context.Context, tenantID string, filter Filter) ([]order.Order, error)
	// UpdateStatus returns order.ErrConflict unless the stored status is still `from`.
	UpdateStatus(ctx context.Context, tenantID, id string, from, to order.Status) error
	// Assign sets the driver and the status "assigned", with the same conflict rule.
	Assign(ctx context.Context, tenantID, id string, from order.Status, driverID, driverName string) error
}

// Drivers looks up who may be assigned: an active driver of the company.
type Drivers interface {
	DriverName(ctx context.Context, companyID, userID string) (string, error)
}

type Service struct {
	repo    Repository
	drivers Drivers
}

func NewService(repo Repository, drivers Drivers) *Service {
	return &Service{repo: repo, drivers: drivers}
}

func (s *Service) Create(ctx context.Context, actor access.Actor, draft order.Draft) (order.Order, error) {
	if !actor.Can(access.CreateOrders) {
		return order.Order{}, access.ErrForbidden
	}
	// Postgres keeps microseconds, so do the same everywhere.
	now := time.Now().UTC().Truncate(time.Microsecond)
	o, err := order.New(uuid.NewString(), actor.CompanyID, draft, now)
	if err != nil {
		return order.Order{}, err
	}
	return s.repo.Create(ctx, o)
}

// Get hides orders the actor may not see: they look like they do not exist.
func (s *Service) Get(ctx context.Context, actor access.Actor, id string) (order.Order, error) {
	o, err := s.repo.Get(ctx, actor.CompanyID, id)
	if err != nil {
		return order.Order{}, err
	}
	if !actor.Can(access.SeeAllOrders) && o.DriverID != actor.UserID {
		return order.Order{}, order.ErrNotFound
	}
	return o, nil
}

func (s *Service) List(ctx context.Context, actor access.Actor, status order.Status) ([]order.Order, error) {
	filter := Filter{Status: status}
	if !actor.Can(access.SeeAllOrders) {
		filter.DriverID = actor.UserID
	}
	return s.repo.List(ctx, actor.CompanyID, filter)
}

func (s *Service) ChangeStatus(ctx context.Context, actor access.Actor, id string, to order.Status) (order.Order, error) {
	o, err := s.Get(ctx, actor, id)
	if err != nil {
		return order.Order{}, err
	}
	if !slices.Contains(o.TransitionsFor(actor), to) {
		if to == order.StatusAssigned || !o.Status.CanBecome(to) {
			return order.Order{}, order.ErrForbiddenTransition
		}
		return order.Order{}, access.ErrForbidden
	}
	if err := s.repo.UpdateStatus(ctx, actor.CompanyID, id, o.Status, to); err != nil {
		return order.Order{}, err
	}
	o.Status = to
	return o, nil
}

func (s *Service) AssignDriver(ctx context.Context, actor access.Actor, id, driverID string) (order.Order, error) {
	if !actor.Can(access.AssignDrivers) {
		return order.Order{}, access.ErrForbidden
	}
	o, err := s.Get(ctx, actor, id)
	if err != nil {
		return order.Order{}, err
	}
	if !o.AssignableBy(actor) {
		return order.Order{}, order.ErrForbiddenTransition
	}
	name, err := s.drivers.DriverName(ctx, actor.CompanyID, driverID)
	if errors.Is(err, access.ErrMemberNotFound) {
		return order.Order{}, &order.ValidationError{Fields: map[string]string{"driver": order.Invalid}}
	}
	if err != nil {
		return order.Order{}, err
	}
	if err := s.repo.Assign(ctx, actor.CompanyID, id, o.Status, driverID, name); err != nil {
		return order.Order{}, err
	}
	o.Status, o.DriverID, o.DriverName = order.StatusAssigned, driverID, name
	return o, nil
}
