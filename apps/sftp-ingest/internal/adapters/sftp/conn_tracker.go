package sftpadapter

import (
	"net"
	"sync"
)

// connTracker bounds open SSH connections overall and per source address, and open SFTP sessions
// per ingress account. All limits are checked under one lock; releases are idempotent.
type connTracker struct {
	mu         sync.Mutex
	total      int
	perIP      map[string]int
	sessions   map[string]int
	maxTotal   int
	maxPerIP   int
	maxPerAcct int
}

func newConnTracker(maxTotal, maxPerIP, maxPerAcct int) *connTracker {
	return &connTracker{perIP: map[string]int{}, sessions: map[string]int{}, maxTotal: maxTotal, maxPerIP: maxPerIP, maxPerAcct: maxPerAcct}
}

func hostOnly(addr net.Addr) string {
	if addr == nil {
		return ""
	}
	host, _, err := net.SplitHostPort(addr.String())
	if err != nil {
		return addr.String()
	}
	return host
}

func (t *connTracker) admit(conn net.Conn) (net.Conn, bool) {
	ip := hostOnly(conn.RemoteAddr())
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.total >= t.maxTotal || t.perIP[ip] >= t.maxPerIP {
		return nil, false
	}
	t.total++
	t.perIP[ip]++
	return &trackedConn{Conn: conn, release: func() {
		t.mu.Lock()
		defer t.mu.Unlock()
		t.total--
		if t.perIP[ip]--; t.perIP[ip] <= 0 {
			delete(t.perIP, ip)
		}
	}}, true
}

func (t *connTracker) openSession(accountID string) (func(), bool) {
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.sessions[accountID] >= t.maxPerAcct {
		return nil, false
	}
	t.sessions[accountID]++
	var once sync.Once
	return func() {
		once.Do(func() {
			t.mu.Lock()
			defer t.mu.Unlock()
			if t.sessions[accountID]--; t.sessions[accountID] <= 0 {
				delete(t.sessions, accountID)
			}
		})
	}, true
}

type trackedConn struct {
	net.Conn
	once    sync.Once
	release func()
}

func (c *trackedConn) Close() error {
	c.once.Do(c.release)
	return c.Conn.Close()
}
