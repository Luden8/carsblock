package accounts

import (
	"context"
	"time"

	"github.com/carsblock/api/internal/domain/access"
)

type Company struct {
	ID        string
	Name      string
	Active    bool
	CreatedAt time.Time
}

// Principal is an authenticated session.
type Principal struct {
	Actor   access.Actor
	Name    string
	Company string
}

// Store keeps companies, people, sessions and invites. Tokens are stored only as hashes.
type Store interface {
	CreateCompany(ctx context.Context, c Company) error
	SetCompanyActive(ctx context.Context, id string, active bool) error
	Companies(ctx context.Context) ([]Company, error)

	// CreateMember returns access.ErrLoginTaken when the login exists anywhere.
	CreateMember(ctx context.Context, m access.Member) error
	Member(ctx context.Context, companyID, userID string) (access.Member, error)
	// Members is ordered by name.
	Members(ctx context.Context, companyID string) ([]access.Member, error)
	UpdateMember(ctx context.Context, companyID, userID string, role access.Role, active bool) error
	// Credentials finds an active member of an active company.
	Credentials(ctx context.Context, login string) (access.Member, string, error)
	SetPassword(ctx context.Context, userID, hash string) error

	// RolePermissions holds only the roles the company has changed.
	RolePermissions(ctx context.Context, companyID string) (map[access.Role][]access.Permission, error)
	SetRolePermissions(ctx context.Context, companyID string, role access.Role, permissions []access.Permission) error

	// Dashboard is nil until the person arranges one; an empty slice is a real choice.
	Dashboard(ctx context.Context, companyID, userID string) ([]string, error)
	SetDashboard(ctx context.Context, companyID, userID string, widgets []string) error

	CreateSession(ctx context.Context, tokenHash []byte, userID, companyID string, expires time.Time) error
	// Session returns access.ErrUnauthenticated unless the session is unexpired
	// and both the member and the company are active.
	Session(ctx context.Context, tokenHash []byte, now time.Time) (Principal, error)
	DeleteSession(ctx context.Context, tokenHash []byte) error
	DeleteSessions(ctx context.Context, userID string) error

	// ReplaceInvite drops earlier invites of the user.
	ReplaceInvite(ctx context.Context, tokenHash []byte, userID, companyID string, expires time.Time) error
	// TakeInvite consumes an unexpired invite exactly once, else access.ErrInviteInvalid.
	TakeInvite(ctx context.Context, tokenHash []byte, now time.Time) (userID, companyID string, err error)
}

// Hasher turns passwords into storable hashes.
type Hasher interface {
	Hash(password string) (string, error)
	Verify(hash, password string) bool
}
