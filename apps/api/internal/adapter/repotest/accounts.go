package repotest

import (
	"context"
	"crypto/sha256"
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/google/uuid"
)

// RunAccounts holds the behaviour every accounts.Store must satisfy.
func RunAccounts(t *testing.T, newStore func(t *testing.T) accounts.Store) {
	ctx := context.Background()
	now := time.Date(2026, 12, 8, 9, 0, 0, 0, time.UTC)
	hash := func() []byte { sum := sha256.Sum256([]byte(uuid.NewString())); return sum[:] }

	seed := func(t *testing.T, store accounts.Store, role access.Role) access.Member {
		t.Helper()
		company := accounts.Company{ID: uuid.NewString(), Name: "Демо", Active: true, CreatedAt: now}
		if err := store.CreateCompany(ctx, company); err != nil {
			t.Fatal(err)
		}
		m := access.Member{
			UserID: uuid.NewString(), CompanyID: company.ID, Name: "Айбек",
			Login: uuid.NewString() + "@demo.test", Role: role, Active: true, Pending: true,
		}
		if err := store.CreateMember(ctx, m); err != nil {
			t.Fatal(err)
		}
		return m
	}

	t.Run("stores members and their password state", func(t *testing.T) {
		store := newStore(t)
		m := seed(t, store, access.Driver)
		got, err := store.Member(ctx, m.CompanyID, m.UserID)
		if err != nil || got != m {
			t.Fatalf("%+v %v", got, err)
		}
		if err := store.SetPassword(ctx, m.UserID, "hash"); err != nil {
			t.Fatal(err)
		}
		found, stored, err := store.Credentials(ctx, m.Login)
		if err != nil || stored != "hash" || found.Pending || found.UserID != m.UserID {
			t.Errorf("%+v %q %v", found, stored, err)
		}
		list, err := store.Members(ctx, m.CompanyID)
		if err != nil || len(list) != 1 || list[0].UserID != m.UserID {
			t.Errorf("%+v %v", list, err)
		}
	})

	t.Run("a login is unique across companies", func(t *testing.T) {
		store := newStore(t)
		first, second := seed(t, store, access.Owner), seed(t, store, access.Owner)
		clash := first
		clash.UserID, clash.CompanyID = uuid.NewString(), second.CompanyID
		if err := store.CreateMember(ctx, clash); !errors.Is(err, access.ErrLoginTaken) {
			t.Errorf("got %v", err)
		}
	})

	t.Run("role settings and dashboards stay inside their company", func(t *testing.T) {
		store := newStore(t)
		m, other := seed(t, store, access.Driver), seed(t, store, access.Driver)
		for _, wanted := range [][]access.Permission{{access.SeePrices}, {}} {
			if err := store.SetRolePermissions(ctx, m.CompanyID, access.Driver, wanted); err != nil {
				t.Fatal(err)
			}
			got, err := store.RolePermissions(ctx, m.CompanyID)
			if err != nil || got[access.Driver] == nil || len(got[access.Driver]) != len(wanted) {
				t.Fatalf("%#v %v", got, err)
			}
		}
		if got, err := store.RolePermissions(ctx, other.CompanyID); err != nil || len(got) != 0 {
			t.Errorf("other company: %v %v", got, err)
		}
		if got, err := store.Dashboard(ctx, m.CompanyID, m.UserID); err != nil || got != nil {
			t.Fatalf("no layout yet: %#v %v", got, err)
		}
		for _, wanted := range [][]string{{"map", "summary"}, {}} {
			if err := store.SetDashboard(ctx, m.CompanyID, m.UserID, wanted); err != nil {
				t.Fatal(err)
			}
			got, err := store.Dashboard(ctx, m.CompanyID, m.UserID)
			if err != nil || got == nil || !slices.Equal(got, wanted) {
				t.Fatalf("%#v %v", got, err)
			}
		}
		if got, err := store.Dashboard(ctx, other.CompanyID, m.UserID); err != nil || got != nil {
			t.Errorf("other company: %v %v", got, err)
		}
	})

	t.Run("members are scoped by company", func(t *testing.T) {
		store := newStore(t)
		m, other := seed(t, store, access.Driver), seed(t, store, access.Owner)
		for _, id := range []string{m.UserID, "not-a-uuid"} {
			if _, err := store.Member(ctx, other.CompanyID, id); !errors.Is(err, access.ErrMemberNotFound) {
				t.Errorf("Member(%q): %v", id, err)
			}
		}
		err := store.UpdateMember(ctx, other.CompanyID, m.UserID, access.Owner, false)
		if !errors.Is(err, access.ErrMemberNotFound) {
			t.Errorf("UpdateMember: %v", err)
		}
		if got, _ := store.Member(ctx, m.CompanyID, m.UserID); got.Role != access.Driver || !got.Active {
			t.Errorf("changed by another company: %+v", got)
		}
	})

	t.Run("sessions follow expiry, role and activity", func(t *testing.T) {
		store := newStore(t)
		m := seed(t, store, access.Logist)
		token := hash()
		if err := store.CreateSession(ctx, token, m.UserID, m.CompanyID, now.Add(time.Hour)); err != nil {
			t.Fatal(err)
		}
		got, err := store.Session(ctx, token, now)
		if err != nil || got.Actor.UserID != m.UserID || got.Actor.CompanyID != m.CompanyID ||
			got.Actor.Role != access.Logist || got.Name != "Айбек" || got.Company != "Демо" {
			t.Fatalf("%+v %v", got, err)
		}
		denied := func(when string, at time.Time) {
			t.Helper()
			if _, err := store.Session(ctx, token, at); !errors.Is(err, access.ErrUnauthenticated) {
				t.Errorf("%s: %v", when, err)
			}
		}
		denied("expired", now.Add(time.Hour))

		// Роль читается на каждом запросе, а не запоминается в сессии.
		store.UpdateMember(ctx, m.CompanyID, m.UserID, access.Driver, true)
		if got, _ := store.Session(ctx, token, now); got.Actor.Role != access.Driver {
			t.Errorf("stale role: %s", got.Actor.Role)
		}
		store.UpdateMember(ctx, m.CompanyID, m.UserID, access.Driver, false)
		denied("blocked member", now)
		if _, _, err := store.Credentials(ctx, m.Login); !errors.Is(err, access.ErrMemberNotFound) {
			t.Errorf("blocked credentials: %v", err)
		}
		store.UpdateMember(ctx, m.CompanyID, m.UserID, access.Driver, true)
		store.SetCompanyActive(ctx, m.CompanyID, false)
		denied("blocked company", now)
		store.SetCompanyActive(ctx, m.CompanyID, true)
		store.DeleteSessions(ctx, m.UserID)
		denied("deleted", now)
	})

	t.Run("an invite works once, only the latest one", func(t *testing.T) {
		store := newStore(t)
		m := seed(t, store, access.Driver)
		old, fresh, stale := hash(), hash(), hash()
		take := func(token []byte, at time.Time) error {
			_, _, err := store.TakeInvite(ctx, token, at)
			return err
		}
		store.ReplaceInvite(ctx, old, m.UserID, m.CompanyID, now.Add(time.Hour))
		store.ReplaceInvite(ctx, fresh, m.UserID, m.CompanyID, now.Add(time.Hour))
		if err := take(old, now); !errors.Is(err, access.ErrInviteInvalid) {
			t.Errorf("replaced: %v", err)
		}
		userID, companyID, err := store.TakeInvite(ctx, fresh, now)
		if err != nil || userID != m.UserID || companyID != m.CompanyID {
			t.Fatalf("%q %q %v", userID, companyID, err)
		}
		if err := take(fresh, now); !errors.Is(err, access.ErrInviteInvalid) {
			t.Errorf("second use: %v", err)
		}
		store.ReplaceInvite(ctx, stale, m.UserID, m.CompanyID, now)
		if err := take(stale, now); !errors.Is(err, access.ErrInviteInvalid) {
			t.Errorf("expired: %v", err)
		}
	})
}
