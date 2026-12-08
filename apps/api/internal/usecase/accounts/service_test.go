package accounts_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
)

// plainHasher keeps tests fast. The real one is tested in adapter/password.
type plainHasher struct{}

func (plainHasher) Hash(p string) (string, error) { return "h:" + p, nil }
func (plainHasher) Verify(hash, p string) bool    { return hash == "h:"+p }

type clock struct{ now time.Time }

func (c *clock) Now() time.Time { return c.now }

var ctx = context.Background()

func setup(t *testing.T) (*accounts.Service, *clock, access.Actor) {
	t.Helper()
	c := &clock{time.Date(2026, 12, 8, 9, 0, 0, 0, time.UTC)}
	service := accounts.NewService(memory.NewAccounts(), plainHasher{}, c.Now)
	company, invite, err := service.CreateCompany(ctx, "Демо", "Айбек", "owner@demo.test")
	if err != nil {
		t.Fatal(err)
	}
	session, err := service.AcceptInvite(ctx, invite, "owner-pass")
	if err != nil {
		t.Fatal(err)
	}
	me, err := service.Authenticate(ctx, session)
	if err != nil || me.Actor.CompanyID != company.ID || me.Actor.Role != access.Owner {
		t.Fatalf("%+v %v", me, err)
	}
	return service, c, me.Actor
}

func TestInvitedEmployeeSetsPasswordAndLogsIn(t *testing.T) {
	service, _, owner := setup(t)
	member, invite, err := service.Invite(ctx, owner, "Нурлан", "+996 555 000 001", access.Driver)
	if err != nil || member.Login != "+996555000001" || !member.Pending {
		t.Fatalf("%+v %v", member, err)
	}
	// Пока пароль не задан, войти нельзя.
	if _, err := service.Login(ctx, "+996555000001", ""); !errors.Is(err, access.ErrBadCredentials) {
		t.Errorf("login before invite: %v", err)
	}
	if _, err := service.AcceptInvite(ctx, invite, "short"); !errors.Is(err, access.ErrWeakPassword) {
		t.Errorf("weak: %v", err)
	}
	// Слабый пароль не сжигает ссылку.
	if _, err := service.AcceptInvite(ctx, invite, "driver-pass"); err != nil {
		t.Fatal(err)
	}
	if _, err := service.AcceptInvite(ctx, invite, "someone-else"); !errors.Is(err, access.ErrInviteInvalid) {
		t.Errorf("reused: %v", err)
	}
	if _, err := service.Login(ctx, "996555000001", "driver-pass"); err != nil {
		t.Errorf("login: %v", err)
	}
}

func TestInviteExpires(t *testing.T) {
	service, c, owner := setup(t)
	_, invite, _ := service.Invite(ctx, owner, "Нурлан", "n@demo.test", access.Logist)
	c.now = c.now.Add(73 * time.Hour)
	if _, err := service.AcceptInvite(ctx, invite, "logist-pass"); !errors.Is(err, access.ErrInviteInvalid) {
		t.Errorf("got %v", err)
	}
}

func TestWrongLoginAndPasswordLookTheSame(t *testing.T) {
	service, _, _ := setup(t)
	_, wrongPassword := service.Login(ctx, "owner@demo.test", "nope-nope")
	_, unknownLogin := service.Login(ctx, "ghost@demo.test", "nope-nope")
	if !errors.Is(wrongPassword, access.ErrBadCredentials) || !errors.Is(unknownLogin, access.ErrBadCredentials) {
		t.Errorf("%v / %v", wrongPassword, unknownLogin)
	}
}

func TestGuessingIsThrottled(t *testing.T) {
	service, c, _ := setup(t)
	for range 5 {
		service.Login(ctx, "owner@demo.test", "guess-guess")
	}
	// Даже верный пароль не проходит, пока окно не истекло.
	if _, err := service.Login(ctx, "OWNER@demo.test", "owner-pass"); !errors.Is(err, access.ErrTooManyAttempts) {
		t.Errorf("got %v", err)
	}
	c.now = c.now.Add(16 * time.Minute)
	if _, err := service.Login(ctx, "owner@demo.test", "owner-pass"); err != nil {
		t.Errorf("after window: %v", err)
	}
}

func TestSessionEnds(t *testing.T) {
	service, c, _ := setup(t)
	first, _ := service.Login(ctx, "owner@demo.test", "owner-pass")
	if err := service.Logout(ctx, first); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, first); !errors.Is(err, access.ErrUnauthenticated) {
		t.Errorf("after logout: %v", err)
	}
	second, _ := service.Login(ctx, "owner@demo.test", "owner-pass")
	c.now = c.now.Add(31 * 24 * time.Hour)
	if _, err := service.Authenticate(ctx, second); !errors.Is(err, access.ErrUnauthenticated) {
		t.Errorf("expired: %v", err)
	}
	if _, err := service.Authenticate(ctx, ""); !errors.Is(err, access.ErrUnauthenticated) {
		t.Errorf("empty: %v", err)
	}
}

func TestDisabledEmployeeLosesAccessAtOnce(t *testing.T) {
	service, _, owner := setup(t)
	member, invite, _ := service.Invite(ctx, owner, "Лог", "l@demo.test", access.Logist)
	session, _ := service.AcceptInvite(ctx, invite, "logist-pass")

	off := false
	if err := service.Update(ctx, owner, member.UserID, nil, &off); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, session); !errors.Is(err, access.ErrUnauthenticated) {
		t.Errorf("session: %v", err)
	}
	if _, err := service.Login(ctx, "l@demo.test", "logist-pass"); !errors.Is(err, access.ErrBadCredentials) {
		t.Errorf("login: %v", err)
	}
}

func TestOnlyOwnerManagesMembers(t *testing.T) {
	service, _, owner := setup(t)
	member, _, _ := service.Invite(ctx, owner, "Лог", "l@demo.test", access.Logist)
	logist := access.Actor{UserID: member.UserID, CompanyID: owner.CompanyID, Role: access.Logist}

	if _, _, err := service.Invite(ctx, logist, "X", "x@demo.test", access.Owner); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("invite: %v", err)
	}
	if _, err := service.ReissueInvite(ctx, logist, owner.UserID); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("reissue: %v", err)
	}
	if _, err := service.Members(ctx, logist); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("list: %v", err)
	}
	// Владелец не может запереть сам себя.
	off := false
	if err := service.Update(ctx, owner, owner.UserID, nil, &off); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("self: %v", err)
	}
}

func TestOtherCompanyCannotTouchEmployees(t *testing.T) {
	service, _, owner := setup(t)
	member, _, _ := service.Invite(ctx, owner, "Лог", "l@demo.test", access.Logist)
	_, invite, _ := service.CreateCompany(ctx, "Чужие", "Ч", "other@demo.test")
	session, _ := service.AcceptInvite(ctx, invite, "other-pass")
	other, _ := service.Authenticate(ctx, session)

	if _, err := service.ReissueInvite(ctx, other.Actor, member.UserID); !errors.Is(err, access.ErrMemberNotFound) {
		t.Errorf("reissue: %v", err)
	}
	off := false
	if err := service.Update(ctx, other.Actor, member.UserID, nil, &off); !errors.Is(err, access.ErrMemberNotFound) {
		t.Errorf("update: %v", err)
	}
	// Чужой логин нельзя «пригласить» и тем самым получить доступ к его паролю.
	if _, _, err := service.Invite(ctx, other.Actor, "Лог", "l@demo.test", access.Driver); !errors.Is(err, access.ErrLoginTaken) {
		t.Errorf("invite taken login: %v", err)
	}
}

func TestDisabledCompanyIsLockedOut(t *testing.T) {
	service, _, owner := setup(t)
	session, _ := service.Login(ctx, "owner@demo.test", "owner-pass")
	if err := service.SetCompanyActive(ctx, owner.CompanyID, false); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(ctx, session); !errors.Is(err, access.ErrUnauthenticated) {
		t.Errorf("session: %v", err)
	}
	if _, err := service.Login(ctx, "owner@demo.test", "owner-pass"); !errors.Is(err, access.ErrBadCredentials) {
		t.Errorf("login: %v", err)
	}
}

func TestPlatformAdminRestoresOwnerAccess(t *testing.T) {
	service, _, owner := setup(t)
	invite, err := service.RecoverAccess(ctx, "Owner@Demo.test")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := service.AcceptInvite(ctx, invite, "brand-new-pass"); err != nil {
		t.Fatal(err)
	}
	if _, err := service.Login(ctx, "owner@demo.test", "brand-new-pass"); err != nil {
		t.Errorf("new password: %v", err)
	}
	if _, err := service.Login(ctx, "owner@demo.test", "owner-pass"); !errors.Is(err, access.ErrBadCredentials) {
		t.Errorf("old password: %v", err)
	}
	if _, err := service.RecoverAccess(ctx, "nobody@demo.test"); !errors.Is(err, access.ErrMemberNotFound) {
		t.Errorf("unknown: %v", err)
	}
	if err := service.SetCompanyActive(ctx, owner.CompanyID, false); err != nil {
		t.Fatal(err)
	}
	if _, err := service.RecoverAccess(ctx, "owner@demo.test"); !errors.Is(err, access.ErrMemberNotFound) {
		t.Errorf("disabled company: %v", err)
	}
}
