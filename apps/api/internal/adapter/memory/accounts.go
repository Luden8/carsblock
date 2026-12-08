package memory

import (
	"context"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
)

type grant struct {
	userID, companyID string
	expires           time.Time
}

type Accounts struct {
	mu        sync.Mutex
	companies map[string]accounts.Company
	members   map[string]access.Member // by user id
	passwords map[string]string
	sessions  map[string]grant
	invites   map[string]grant
	roles     map[string]map[access.Role][]access.Permission // by company id
	layouts   map[[2]string][]string                         // by company and user id
}

func NewAccounts() *Accounts {
	return &Accounts{
		companies: map[string]accounts.Company{},
		members:   map[string]access.Member{},
		passwords: map[string]string{},
		sessions:  map[string]grant{},
		invites:   map[string]grant{},
		roles:     map[string]map[access.Role][]access.Permission{},
		layouts:   map[[2]string][]string{},
	}
}

func (a *Accounts) CreateCompany(_ context.Context, c accounts.Company) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.companies[c.ID] = c
	return nil
}

func (a *Accounts) SetCompanyActive(_ context.Context, id string, active bool) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	company, ok := a.companies[id]
	if !ok {
		return access.ErrMemberNotFound
	}
	company.Active = active
	a.companies[id] = company
	return nil
}

func (a *Accounts) Companies(context.Context) ([]accounts.Company, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	result := []accounts.Company{}
	for _, c := range a.companies {
		result = append(result, c)
	}
	slices.SortFunc(result, func(x, y accounts.Company) int { return x.CreatedAt.Compare(y.CreatedAt) })
	return result, nil
}

func (a *Accounts) CreateMember(_ context.Context, m access.Member) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	for _, existing := range a.members {
		if existing.Login == m.Login {
			return access.ErrLoginTaken
		}
	}
	m.Pending = true
	a.members[m.UserID] = m
	return nil
}

func (a *Accounts) view(m access.Member) access.Member {
	m.Pending = a.passwords[m.UserID] == ""
	return m
}

func (a *Accounts) Member(_ context.Context, companyID, userID string) (access.Member, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	m, ok := a.members[userID]
	if !ok || m.CompanyID != companyID {
		return access.Member{}, access.ErrMemberNotFound
	}
	return a.view(m), nil
}

func (a *Accounts) Members(_ context.Context, companyID string) ([]access.Member, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	result := []access.Member{}
	for _, m := range a.members {
		if m.CompanyID == companyID {
			result = append(result, a.view(m))
		}
	}
	slices.SortFunc(result, func(x, y access.Member) int {
		return strings.Compare(x.Name+x.UserID, y.Name+y.UserID)
	})
	return result, nil
}

func (a *Accounts) UpdateMember(_ context.Context, companyID, userID string, role access.Role, active bool) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	m, ok := a.members[userID]
	if !ok || m.CompanyID != companyID {
		return access.ErrMemberNotFound
	}
	m.Role, m.Active = role, active
	a.members[userID] = m
	return nil
}

func (a *Accounts) Credentials(_ context.Context, login string) (access.Member, string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	for _, m := range a.members {
		if m.Login == login && m.Active && a.companies[m.CompanyID].Active {
			return a.view(m), a.passwords[m.UserID], nil
		}
	}
	return access.Member{}, "", access.ErrMemberNotFound
}

func (a *Accounts) SetPassword(_ context.Context, userID, hash string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.passwords[userID] = hash
	return nil
}

func (a *Accounts) CreateSession(_ context.Context, hash []byte, userID, companyID string, expires time.Time) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.sessions[string(hash)] = grant{userID, companyID, expires}
	return nil
}

func (a *Accounts) Session(_ context.Context, hash []byte, now time.Time) (accounts.Principal, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	g, ok := a.sessions[string(hash)]
	m, company := a.members[g.userID], a.companies[g.companyID]
	if !ok || !now.Before(g.expires) || !m.Active || m.CompanyID != g.companyID || !company.Active {
		return accounts.Principal{}, access.ErrUnauthenticated
	}
	return accounts.Principal{
		Actor:   access.Actor{UserID: m.UserID, CompanyID: m.CompanyID, Role: m.Role},
		Name:    m.Name,
		Company: company.Name,
	}, nil
}

func (a *Accounts) DeleteSession(_ context.Context, hash []byte) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	delete(a.sessions, string(hash))
	return nil
}

func (a *Accounts) DeleteSessions(_ context.Context, userID string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	for key, g := range a.sessions {
		if g.userID == userID {
			delete(a.sessions, key)
		}
	}
	return nil
}

func (a *Accounts) ReplaceInvite(_ context.Context, hash []byte, userID, companyID string, expires time.Time) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	for key, g := range a.invites {
		if g.userID == userID {
			delete(a.invites, key)
		}
	}
	a.invites[string(hash)] = grant{userID, companyID, expires}
	return nil
}

func (a *Accounts) TakeInvite(_ context.Context, hash []byte, now time.Time) (string, string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	g, ok := a.invites[string(hash)]
	if !ok || !now.Before(g.expires) {
		return "", "", access.ErrInviteInvalid
	}
	delete(a.invites, string(hash))
	return g.userID, g.companyID, nil
}

func (a *Accounts) RolePermissions(_ context.Context, companyID string) (map[access.Role][]access.Permission, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	result := map[access.Role][]access.Permission{}
	for role, permissions := range a.roles[companyID] {
		result[role] = append([]access.Permission{}, permissions...)
	}
	return result, nil
}

func (a *Accounts) SetRolePermissions(_ context.Context, companyID string, role access.Role, permissions []access.Permission) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.roles[companyID] == nil {
		a.roles[companyID] = map[access.Role][]access.Permission{}
	}
	a.roles[companyID][role] = append([]access.Permission{}, permissions...)
	return nil
}

func (a *Accounts) Dashboard(_ context.Context, companyID, userID string) ([]string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	widgets, ok := a.layouts[[2]string{companyID, userID}]
	if !ok {
		return nil, nil
	}
	return append([]string{}, widgets...), nil
}

func (a *Accounts) SetDashboard(_ context.Context, companyID, userID string, widgets []string) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	a.layouts[[2]string{companyID, userID}] = append([]string{}, widgets...)
	return nil
}
