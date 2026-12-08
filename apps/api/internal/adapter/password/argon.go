// Package password hashes passwords with Argon2id (OWASP parameters).
package password

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	memoryKiB = 19 * 1024
	passes    = 2
	threads   = 1
	keyLen    = 32
	saltLen   = 16
	// Each hash takes 19 MiB: bounding parallelism stops a login flood from exhausting memory.
	parallel = 4
)

type Argon2id struct{ slots chan struct{} }

func NewArgon2id() *Argon2id { return &Argon2id{slots: make(chan struct{}, parallel)} }

var encoding = base64.RawStdEncoding

func (a *Argon2id) key(password string, salt []byte) []byte {
	a.slots <- struct{}{}
	defer func() { <-a.slots }()
	return argon2.IDKey([]byte(password), salt, passes, memoryKiB, threads, keyLen)
}

var prefix = fmt.Sprintf("$argon2id$v=%d$m=%d,t=%d,p=%d$", argon2.Version, memoryKiB, passes, threads)

func (a *Argon2id) Hash(password string) (string, error) {
	salt := make([]byte, saltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	return prefix + encoding.EncodeToString(salt) + "$" + encoding.EncodeToString(a.key(password, salt)), nil
}

// Verify accepts only hashes made with the current parameters. Changing them
// requires reading the old ones here too.
func (a *Argon2id) Verify(hash, password string) bool {
	rest, ok := strings.CutPrefix(hash, prefix)
	if !ok {
		return false
	}
	saltText, keyText, ok := strings.Cut(rest, "$")
	if !ok {
		return false
	}
	salt, saltErr := encoding.DecodeString(saltText)
	want, keyErr := encoding.DecodeString(keyText)
	if saltErr != nil || keyErr != nil || len(salt) == 0 {
		return false
	}
	return subtle.ConstantTimeCompare(a.key(password, salt), want) == 1
}
