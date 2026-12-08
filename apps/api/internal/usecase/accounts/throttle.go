package accounts

import (
	"sync"
	"time"
)

const (
	maxAttempts = 5
	window      = 15 * time.Minute
	sweepAbove  = 10_000
)

// throttle counts login attempts per login. It is in memory: with several API
// instances it has to move to shared storage.
type throttle struct {
	mu       sync.Mutex
	attempts map[string][]time.Time
}

// take registers an attempt before the password is checked, so parallel guesses
// cannot slip past the limit.
func (t *throttle) take(login string, now time.Time) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.attempts == nil {
		t.attempts = map[string][]time.Time{}
	}
	if len(t.attempts) > sweepAbove {
		for key, times := range t.attempts {
			if now.Sub(times[len(times)-1]) >= window {
				delete(t.attempts, key)
			}
		}
	}
	recent := t.attempts[login][:0]
	for _, at := range t.attempts[login] {
		if now.Sub(at) < window {
			recent = append(recent, at)
		}
	}
	if len(recent) >= maxAttempts {
		t.attempts[login] = recent
		return false
	}
	t.attempts[login] = append(recent, now)
	return true
}

func (t *throttle) reset(login string) {
	t.mu.Lock()
	defer t.mu.Unlock()
	delete(t.attempts, login)
}
