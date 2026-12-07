// Package orders holds the application scenarios for transport orders.
package orders

import (
	"context"
	"time"

	"github.com/carsblock/api/internal/domain/order"
	"github.com/google/uuid"
)

// Repository is the storage port. Every method is scoped by tenant.
type Repository interface {
	// Create stores the order and assigns the next number within its tenant.
	Create(ctx context.Context, o order.Order) (order.Order, error)
	Get(ctx context.Context, tenantID, id string) (order.Order, error)
	// List returns newest first. An empty status means all statuses.
	List(ctx context.Context, tenantID string, status order.Status) ([]order.Order, error)
	// UpdateStatus returns order.ErrConflict unless the stored status is still `from`.
	UpdateStatus(ctx context.Context, tenantID, id string, from, to order.Status) error
}

type Service struct{ repo Repository }

func NewService(repo Repository) *Service { return &Service{repo: repo} }

func (s *Service) Create(ctx context.Context, tenantID string, draft order.Draft) (order.Order, error) {
	// Postgres keeps microseconds, so do the same everywhere.
	now := time.Now().UTC().Truncate(time.Microsecond)
	o, err := order.New(uuid.NewString(), tenantID, draft, now)
	if err != nil {
		return order.Order{}, err
	}
	return s.repo.Create(ctx, o)
}

func (s *Service) Get(ctx context.Context, tenantID, id string) (order.Order, error) {
	return s.repo.Get(ctx, tenantID, id)
}

func (s *Service) List(ctx context.Context, tenantID string, status order.Status) ([]order.Order, error) {
	return s.repo.List(ctx, tenantID, status)
}

func (s *Service) ChangeStatus(ctx context.Context, tenantID, id string, to order.Status) (order.Order, error) {
	o, err := s.repo.Get(ctx, tenantID, id)
	if err != nil {
		return order.Order{}, err
	}
	if !o.Status.CanBecome(to) {
		return order.Order{}, order.ErrForbiddenTransition
	}
	if err := s.repo.UpdateStatus(ctx, tenantID, id, o.Status, to); err != nil {
		return order.Order{}, err
	}
	o.Status = to
	return o, nil
}
