package password_test

import (
	"strings"
	"testing"

	"github.com/carsblock/api/internal/adapter/password"
)

func TestArgon(t *testing.T) {
	h := password.NewArgon2id()
	first, err := h.Hash("пароль-водителя")
	if err != nil {
		t.Fatal(err)
	}
	second, _ := h.Hash("пароль-водителя")
	if first == second || strings.Contains(first, "пароль") || !strings.HasPrefix(first, "$argon2id$") {
		t.Errorf("hashes must be salted and opaque: %s", first)
	}
	if !h.Verify(first, "пароль-водителя") || h.Verify(first, "пароль-водител") {
		t.Error("verify")
	}
	for _, broken := range []string{"", "plain", "$argon2id$v=19$m=1,t=1,p=1$!!$!!", "$argon2id$v=19$m=999999999,t=1,p=1$YWJj$YWJj"} {
		if h.Verify(broken, "x") {
			t.Errorf("accepted %q", broken)
		}
	}
}
