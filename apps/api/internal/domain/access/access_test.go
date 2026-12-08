package access_test

import (
	"strings"
	"testing"

	"github.com/carsblock/api/internal/domain/access"
)

// Таблица прав по умолчанию целиком: любое изменение должно быть видно в этом тесте.
func TestPermissionMatrix(t *testing.T) {
	all := []access.Permission{
		access.SeeAllOrders, access.CreateOrders, access.SeePrices, access.AssignDrivers,
		access.ChangeStatuses, access.CancelOrders, access.ManageBudgets, access.ManageMembers,
	}
	want := map[access.Role]string{
		access.Owner:  "11111111",
		access.Logist: "11111110",
		access.Driver: "00000000",
		"hacker":      "00000000",
		"":            "00000000",
	}
	for role, row := range want {
		for i, permission := range all {
			if got := (access.Actor{Role: role}).Can(permission); got != (row[i] == '1') {
				t.Errorf("%q %s: got %v", role, permission, got)
			}
		}
	}
}

func TestNormalizeLogin(t *testing.T) {
	valid := map[string]string{
		" Owner@Demo.Test ":   "owner@demo.test",
		"+996 (555) 12-34-56": "+996555123456",
		"996555123456":        "+996555123456",
	}
	for input, want := range valid {
		if got, ok := access.NormalizeLogin(input); !ok || got != want {
			t.Errorf("%q: got %q %v", input, got, ok)
		}
	}
	// Местный формат с нулём неоднозначен: страну не угадываем.
	for _, input := range []string{"", "bob", "a@b", "0555123456", "+12", "+996555123456789012", "a b@demo.test"} {
		if got, ok := access.NormalizeLogin(input); ok {
			t.Errorf("%q accepted as %q", input, got)
		}
	}
}

func TestPasswordLength(t *testing.T) {
	for password, want := range map[string]bool{
		"1234567": false, "12345678": true, "пароль12": true,
		strings.Repeat("a", 128): true, strings.Repeat("a", 129): false,
	} {
		if got := access.ValidPassword(password); got != want {
			t.Errorf("len %d: %v", len(password), got)
		}
	}
}
