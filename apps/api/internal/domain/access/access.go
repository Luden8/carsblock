// Package access describes who may do what.
package access

import (
	"errors"
	"regexp"
	"strings"
	"unicode/utf8"
)

var (
	ErrForbidden       = errors.New("not allowed for this role")
	ErrUnauthenticated = errors.New("authentication required")
	ErrBadCredentials  = errors.New("wrong login or password")
	ErrTooManyAttempts = errors.New("too many login attempts")
	ErrLoginTaken      = errors.New("login is already registered")
	ErrWeakPassword    = errors.New("password length is not allowed")
	ErrInviteInvalid   = errors.New("invite is invalid or expired")
	ErrMemberNotFound  = errors.New("member not found")
)

type Role string

const (
	Owner  Role = "owner"
	Logist Role = "logist"
	Driver Role = "driver"
)

type Permission string

const (
	CreateOrders  Permission = "orders:create"
	SeeAllOrders  Permission = "orders:read-all"
	SeePrices     Permission = "prices:read"
	AssignDrivers Permission = "orders:assign"
	ManageMembers Permission = "members:manage"
)

// grants is the whole permission model. Anything not listed is denied.
var grants = map[Role][]Permission{
	Owner:  {CreateOrders, SeeAllOrders, SeePrices, AssignDrivers, ManageMembers},
	Logist: {CreateOrders, SeeAllOrders, SeePrices, AssignDrivers},
	Driver: {},
}

func (r Role) Valid() bool {
	_, ok := grants[r]
	return ok
}

func (r Role) Can(permission Permission) bool {
	for _, granted := range grants[r] {
		if granted == permission {
			return true
		}
	}
	return false
}

// Permissions is never nil.
func (r Role) Permissions() []Permission { return append([]Permission{}, grants[r]...) }

// Actor is the authenticated person acting within one company.
type Actor struct {
	UserID    string
	CompanyID string
	Role      Role
}

func (a Actor) Can(permission Permission) bool { return a.Role.Can(permission) }

// Member is a person's membership in a company.
type Member struct {
	UserID    string
	CompanyID string
	Name      string
	Login     string
	Role      Role
	Active    bool
	Pending   bool // invited, password not set yet
}

var (
	emailPattern = regexp.MustCompile(`^[^@\s]+@[^@\s]+\.[^@\s]+$`)
	phonePattern = regexp.MustCompile(`^\+[1-9][0-9]{8,14}$`)
)

// NormalizeLogin accepts an email or an international phone number.
func NormalizeLogin(input string) (string, bool) {
	s := strings.TrimSpace(input)
	if strings.Contains(s, "@") {
		s = strings.ToLower(s)
		return s, len(s) <= 200 && emailPattern.MatchString(s)
	}
	s = strings.NewReplacer(" ", "", "-", "", "(", "", ")", "").Replace(s)
	if !strings.HasPrefix(s, "+") {
		s = "+" + s
	}
	return s, phonePattern.MatchString(s)
}

// ValidPassword follows NIST: length matters, composition rules do not.
func ValidPassword(password string) bool {
	n := utf8.RuneCountInString(password)
	return n >= 8 && n <= 128
}
