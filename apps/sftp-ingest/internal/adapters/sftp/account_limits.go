package sftpadapter

import "sync"

// accountUsage counts the bytes waiting per account. It is set from disk whenever a file is
// opened and grows with every write, so files opened side by side share one limit.
type accountUsage struct {
	mu    sync.Mutex
	bytes map[string]int64
}

func newAccountUsage() *accountUsage {
	return &accountUsage{bytes: map[string]int64{}}
}

func (u *accountUsage) set(accountID string, total int64) {
	u.mu.Lock()
	defer u.mu.Unlock()
	u.bytes[accountID] = total
}

// grow adds delta unless the account would exceed max (0 or less: no limit).
func (u *accountUsage) grow(accountID string, delta, max int64) bool {
	u.mu.Lock()
	defer u.mu.Unlock()
	if max > 0 && u.bytes[accountID]+delta > max {
		return false
	}
	u.bytes[accountID] += delta
	return true
}

// ingestSlots bounds how many finished files are held in memory at once: one per account, so an
// account with many files cannot make the others wait, and maxTotal overall.
type ingestSlots struct {
	mu       sync.Mutex
	accounts map[string]*accountSlot
	total    chan struct{}
}

type accountSlot struct {
	slot  chan struct{}
	users int
}

func newIngestSlots(maxTotal int) *ingestSlots {
	return &ingestSlots{accounts: map[string]*accountSlot{}, total: make(chan struct{}, maxTotal)}
}

// acquire waits for a slot and returns the function that frees it.
func (s *ingestSlots) acquire(accountID string) func() {
	s.mu.Lock()
	acct := s.accounts[accountID]
	if acct == nil {
		acct = &accountSlot{slot: make(chan struct{}, 1)}
		s.accounts[accountID] = acct
	}
	acct.users++
	s.mu.Unlock()

	acct.slot <- struct{}{}
	s.total <- struct{}{}
	return func() {
		<-s.total
		<-acct.slot
		s.mu.Lock()
		defer s.mu.Unlock()
		if acct.users--; acct.users == 0 {
			delete(s.accounts, accountID)
		}
	}
}
