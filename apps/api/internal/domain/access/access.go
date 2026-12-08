// Package access describes who may do what.
package access

import (
	"errors"
	"regexp"
	"slices"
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

	ErrUnknownPermission = errors.New("permission cannot be configured")
)

type Role string

const (
	Owner  Role = "owner"
	Logist Role = "logist"
	Driver Role = "driver"
)

type Permission string

const (
	SeeAllOrders   Permission = "orders:read-all"
	CreateOrders   Permission = "orders:create"
	SeePrices      Permission = "prices:read"
	AssignDrivers  Permission = "orders:assign"
	ChangeStatuses Permission = "orders:status"
	CancelOrders   Permission = "orders:cancel"
	ManageBudgets  Permission = "budget:manage"
	ManageMembers  Permission = "members:manage"
)

// Configurable lists what an owner may switch on or off for other roles, in display
// order. Managing people and permissions is not here: it would let a role promote itself.
var Configurable = []Permission{
	SeeAllOrders, CreateOrders, SeePrices, AssignDrivers, ChangeStatuses, CancelOrders, ManageBudgets,
}

// requires keeps a setting meaningful: you cannot act on orders you cannot see,
// and a new order cannot be written without its price.
var requires = map[Permission][]Permission{
	CreateOrders:   {SeeAllOrders, SeePrices},
	AssignDrivers:  {SeeAllOrders},
	ChangeStatuses: {SeeAllOrders},
	CancelOrders:   {SeeAllOrders},
	// A budget shows the price and the profit.
	ManageBudgets: {SeeAllOrders, SeePrices},
}

// defaults apply until the company changes them. Anything not listed is denied.
var defaults = map[Role][]Permission{
	Owner:  append(slices.Clone(Configurable), ManageMembers),
	Logist: Configurable,
	Driver: {},
}

func (r Role) Valid() bool {
	_, ok := defaults[r]
	return ok
}

// Permissions returns the role defaults. It is never nil.
func (r Role) Permissions() []Permission { return append([]Permission{}, defaults[r]...) }

// Configure validates a company's setting for a role and adds what it requires.
func Configure(role Role, wanted []Permission) ([]Permission, error) {
	if role == Owner || !role.Valid() {
		return nil, ErrForbidden
	}
	chosen := map[Permission]bool{}
	for _, permission := range wanted {
		if !slices.Contains(Configurable, permission) {
			return nil, ErrUnknownPermission
		}
		chosen[permission] = true
		for _, needed := range requires[permission] {
			chosen[needed] = true
		}
	}
	result := []Permission{}
	for _, permission := range Configurable {
		if chosen[permission] {
			result = append(result, permission)
		}
	}
	return result, nil
}

// Actor is the authenticated person acting within one company.
type Actor struct {
	UserID    string
	CompanyID string
	Role      Role
	// Granted is the company's setting for the role; nil means the defaults.
	Granted []Permission
}

// Permissions is never nil. The owner cannot be restricted.
func (a Actor) Permissions() []Permission {
	if a.Role == Owner || a.Granted == nil {
		return a.Role.Permissions()
	}
	return append([]Permission{}, a.Granted...)
}

func (a Actor) Can(permission Permission) bool { return slices.Contains(a.Permissions(), permission) }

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
