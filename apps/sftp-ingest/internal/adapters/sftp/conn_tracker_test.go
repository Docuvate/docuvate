package sftpadapter

import (
	"net"
	"testing"
)

type fakeConn struct {
	net.Conn
	addr net.Addr
}

func (f fakeConn) RemoteAddr() net.Addr { return f.addr }
func (f fakeConn) Close() error         { return nil }

func conn(ip string) net.Conn {
	return fakeConn{addr: &net.TCPAddr{IP: net.ParseIP(ip), Port: 40000}}
}

func TestConnTrackerLimitsPerIPAndTotal(t *testing.T) {
	tr := newConnTracker(3, 2, 1)
	a1, ok1 := tr.admit(conn("203.0.113.1"))
	_, ok2 := tr.admit(conn("203.0.113.1"))
	_, ok3 := tr.admit(conn("203.0.113.1"))
	if !ok1 || !ok2 || ok3 {
		t.Fatalf("per-IP: %v %v %v", ok1, ok2, ok3)
	}
	_, okB := tr.admit(conn("203.0.113.2"))
	_, okC := tr.admit(conn("203.0.113.3"))
	if !okB || okC {
		t.Fatalf("total: %v %v", okB, okC)
	}
	_ = a1.Close()
	_ = a1.Close()
	if _, ok := tr.admit(conn("203.0.113.3")); !ok {
		t.Fatal("closed connection not released")
	}
	if _, ok := tr.admit(conn("203.0.113.4")); ok {
		t.Fatal("double close released twice")
	}
}

func TestConnTrackerSessionsPerAccount(t *testing.T) {
	tr := newConnTracker(10, 10, 1)
	release, ok := tr.openSession("acct-a")
	if !ok {
		t.Fatal("first session refused")
	}
	if _, ok := tr.openSession("acct-a"); ok {
		t.Fatal("second session for the same account admitted")
	}
	if _, ok := tr.openSession("acct-b"); !ok {
		t.Fatal("other tenant's account blocked")
	}
	release()
	if _, ok := tr.openSession("acct-a"); !ok {
		t.Fatal("session not released")
	}
}
