// Package accounts holds login, invites and member management.
package accounts

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/google/uuid"
)

const (
	sessionTTL = 30 * 24 * time.Hour
	inviteTTL  = 72 * time.Hour
	maxName    = 100
)

var ErrBadName = errors.New("name is empty or too long")

// ErrBadLogin means the login is neither an email nor an international phone.
var ErrBadLogin = errors.New("login must be an email or a phone number")

type Service struct {
	store    Store
	hasher   Hasher
	now      func() time.Time
	throttle throttle
	dummy    func() string
}

func NewService(store Store, hasher Hasher, now func() time.Time) *Service {
	return &Service{
		store:  store,
		hasher: hasher,
		now:    now,
		// Unknown logins are checked against this, so they take as long as real ones.
		dummy: sync.OnceValue(func() string {
			hash, _ := hasher.Hash("no such user")
			return hash
		}),
	}
}

func newToken() (token string, hash []byte) {
	raw := make([]byte, 32)
	rand.Read(raw) // never fails since Go 1.24
	token = base64.RawURLEncoding.EncodeToString(raw)
	return token, hashToken(token)
}

func hashToken(token string) []byte {
	sum := sha256.Sum256([]byte(token))
	return sum[:]
}

// CreateCompany is for the platform administrator. It returns the owner's invite.
func (s *Service) CreateCompany(ctx context.Context, name, ownerName, login string) (Company, string, error) {
	company := Company{ID: uuid.NewString(), Name: strings.TrimSpace(name), Active: true, CreatedAt: s.now().UTC()}
	if !validName(company.Name) {
		return Company{}, "", ErrBadName
	}
	owner, err := newMember(company.ID, ownerName, login, access.Owner)
	if err != nil {
		return Company{}, "", err
	}
	// Check first, so a taken login does not leave an empty company behind.
	if _, _, err := s.store.Credentials(ctx, owner.Login); err == nil {
		return Company{}, "", access.ErrLoginTaken
	}
	if err := s.store.CreateCompany(ctx, company); err != nil {
		return Company{}, "", err
	}
	if err := s.store.CreateMember(ctx, owner); err != nil {
		return Company{}, "", err
	}
	invite, err := s.issueInvite(ctx, owner.UserID, company.ID)
	return company, invite, err
}

func (s *Service) Companies(ctx context.Context) ([]Company, error) { return s.store.Companies(ctx) }

func (s *Service) SetCompanyActive(ctx context.Context, id string, active bool) error {
	return s.store.SetCompanyActive(ctx, id, active)
}

func validName(name string) bool { return name != "" && utf8.RuneCountInString(name) <= maxName }

func newMember(companyID, name, login string, role access.Role) (access.Member, error) {
	name = strings.TrimSpace(name)
	if !validName(name) {
		return access.Member{}, ErrBadName
	}
	normalized, ok := access.NormalizeLogin(login)
	if !ok {
		return access.Member{}, ErrBadLogin
	}
	return access.Member{
		UserID: uuid.NewString(), CompanyID: companyID, Name: name, Login: normalized,
		Role: role, Active: true, Pending: true,
	}, nil
}

func (s *Service) issueInvite(ctx context.Context, userID, companyID string) (string, error) {
	token, hash := newToken()
	return token, s.store.ReplaceInvite(ctx, hash, userID, companyID, s.now().Add(inviteTTL))
}

func (s *Service) Invite(ctx context.Context, actor access.Actor, name, login string, role access.Role) (access.Member, string, error) {
	if !actor.Can(access.ManageMembers) {
		return access.Member{}, "", access.ErrForbidden
	}
	if !role.Valid() {
		return access.Member{}, "", access.ErrForbidden
	}
	member, err := newMember(actor.CompanyID, name, login, role)
	if err != nil {
		return access.Member{}, "", err
	}
	if err := s.store.CreateMember(ctx, member); err != nil {
		return access.Member{}, "", err
	}
	token, err := s.issueInvite(ctx, member.UserID, member.CompanyID)
	return member, token, err
}

// ReissueInvite lets an owner help someone who lost the link or forgot the password.
// It is safe only while a login belongs to a single company.
func (s *Service) ReissueInvite(ctx context.Context, actor access.Actor, userID string) (string, error) {
	if !actor.Can(access.ManageMembers) || userID == actor.UserID {
		return "", access.ErrForbidden
	}
	if _, err := s.store.Member(ctx, actor.CompanyID, userID); err != nil {
		return "", err
	}
	return s.issueInvite(ctx, userID, actor.CompanyID)
}

// RecoverAccess is for the platform administrator: nobody inside a company can
// help an owner who forgot the password.
func (s *Service) RecoverAccess(ctx context.Context, login string) (string, error) {
	normalized, ok := access.NormalizeLogin(login)
	if !ok {
		return "", ErrBadLogin
	}
	member, _, err := s.store.Credentials(ctx, normalized)
	if err != nil {
		return "", err
	}
	return s.issueInvite(ctx, member.UserID, member.CompanyID)
}

func (s *Service) AcceptInvite(ctx context.Context, token, password string) (string, error) {
	// Before the invite is consumed: a rejected password must not burn the link.
	if !access.ValidPassword(password) {
		return "", access.ErrWeakPassword
	}
	userID, companyID, err := s.store.TakeInvite(ctx, hashToken(token), s.now())
	if err != nil {
		return "", err
	}
	member, err := s.store.Member(ctx, companyID, userID)
	if err != nil || !member.Active {
		return "", access.ErrInviteInvalid
	}
	hash, err := s.hasher.Hash(password)
	if err != nil {
		return "", err
	}
	if err := s.store.SetPassword(ctx, userID, hash); err != nil {
		return "", err
	}
	if err := s.store.DeleteSessions(ctx, userID); err != nil {
		return "", err
	}
	s.throttle.reset(member.Login)
	return s.startSession(ctx, userID, companyID)
}

func (s *Service) startSession(ctx context.Context, userID, companyID string) (string, error) {
	token, hash := newToken()
	return token, s.store.CreateSession(ctx, hash, userID, companyID, s.now().Add(sessionTTL))
}

func (s *Service) Login(ctx context.Context, login, password string) (string, error) {
	normalized, ok := access.NormalizeLogin(login)
	if !ok || !access.ValidPassword(password) {
		return "", access.ErrBadCredentials
	}
	if !s.throttle.take(normalized, s.now()) {
		return "", access.ErrTooManyAttempts
	}
	member, hash, err := s.store.Credentials(ctx, normalized)
	if errors.Is(err, access.ErrMemberNotFound) || (err == nil && hash == "") {
		s.hasher.Verify(s.dummy(), password)
		return "", access.ErrBadCredentials
	}
	if err != nil {
		return "", err
	}
	if !s.hasher.Verify(hash, password) {
		return "", access.ErrBadCredentials
	}
	s.throttle.reset(normalized)
	return s.startSession(ctx, member.UserID, member.CompanyID)
}

func (s *Service) Authenticate(ctx context.Context, token string) (Principal, error) {
	if token == "" {
		return Principal{}, access.ErrUnauthenticated
	}
	me, err := s.store.Session(ctx, hashToken(token), s.now())
	if err != nil {
		return Principal{}, err
	}
	// Read on every request, so a change of permissions applies at once.
	changed, err := s.store.RolePermissions(ctx, me.Actor.CompanyID)
	if err != nil {
		return Principal{}, err
	}
	me.Actor.Granted = changed[me.Actor.Role]
	return me, nil
}

func (s *Service) Logout(ctx context.Context, token string) error {
	return s.store.DeleteSession(ctx, hashToken(token))
}

func (s *Service) Members(ctx context.Context, actor access.Actor) ([]access.Member, error) {
	if !actor.Can(access.ManageMembers) {
		return nil, access.ErrForbidden
	}
	return s.store.Members(ctx, actor.CompanyID)
}

// Drivers lists who can be assigned to an order.
func (s *Service) Drivers(ctx context.Context, actor access.Actor) ([]access.Member, error) {
	if !actor.Can(access.AssignDrivers) {
		return nil, access.ErrForbidden
	}
	members, err := s.store.Members(ctx, actor.CompanyID)
	if err != nil {
		return nil, err
	}
	drivers := []access.Member{}
	for _, m := range members {
		if m.Active && m.Role == access.Driver {
			drivers = append(drivers, m)
		}
	}
	return drivers, nil
}

// DriverName implements the lookup that order assignment needs.
func (s *Service) DriverName(ctx context.Context, companyID, userID string) (string, error) {
	member, err := s.store.Member(ctx, companyID, userID)
	if err != nil {
		return "", err
	}
	if !member.Active || member.Role != access.Driver {
		return "", access.ErrMemberNotFound
	}
	return member.Name, nil
}

// Update changes the role or blocks a member. Nil fields stay as they are.
func (s *Service) Update(ctx context.Context, actor access.Actor, userID string, role *access.Role, active *bool) error {
	// An owner cannot demote or block themselves, so a company never loses its last owner.
	if !actor.Can(access.ManageMembers) || userID == actor.UserID {
		return access.ErrForbidden
	}
	member, err := s.store.Member(ctx, actor.CompanyID, userID)
	if err != nil {
		return err
	}
	if role != nil {
		if !role.Valid() {
			return access.ErrForbidden
		}
		member.Role = *role
	}
	if active != nil {
		member.Active = *active
	}
	if err := s.store.UpdateMember(ctx, actor.CompanyID, userID, member.Role, member.Active); err != nil {
		return err
	}
	if !member.Active {
		return s.store.DeleteSessions(ctx, userID)
	}
	return nil
}
