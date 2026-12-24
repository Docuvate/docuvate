package security

import (
	"net"
	"testing"
	"time"

	gossh "golang.org/x/crypto/ssh"
)

func TestResolveDialAddrRejectsPrivateWithoutAllowlist(t *testing.T) {
	_, err := ResolveDialAddr("127.0.0.1", 22, nil)
	if err == nil {
		t.Fatal("expected loopback to be rejected")
	}
}

func TestResolveDialAddrRejectsHostedOnlyRanges(t *testing.T) {
	for _, host := range []string{"100.64.0.1", "100.127.255.254", "0.0.0.1", "198.18.0.1", "169.254.169.254", "::", "fd00::1", "192.0.0.8", "2002:7f00:1::", "64:ff9b:1::1"} {
		if _, err := ResolveDialAddr(host, 22, nil); err == nil {
			t.Errorf("%s must be rejected", host)
		}
	}
}

func TestPortPolicy(t *testing.T) {
	for _, tc := range []struct {
		port int
		ok   bool
	}{{22, true}, {2222, true}, {65535, true}, {25, false}, {443, false}, {0, false}, {70000, false}} {
		if PortAllowed(tc.port) != tc.ok {
			t.Errorf("port %d: want %v", tc.port, tc.ok)
		}
		if _, err := ResolveDialAddr("8.8.8.8", tc.port, nil); (err == nil) != tc.ok {
			t.Errorf("ResolveDialAddr port %d: err=%v", tc.port, err)
		}
	}
}

func TestResolveDialAddrBracketsIPv6(t *testing.T) {
	addr, err := ResolveDialAddr("2606:4700:4700::1111", 22, nil)
	if err != nil || addr != "[2606:4700:4700::1111]:22" {
		t.Fatalf("addr=%q err=%v", addr, err)
	}
}

func TestDialGivesUpOnServerThatNeverAnswers(t *testing.T) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer ln.Close()
	done := make(chan error, 1)
	go func() {
		_, err := dialSSH(ln.Addr().String(), &gossh.ClientConfig{HostKeyCallback: gossh.InsecureIgnoreHostKey()}, 100*time.Millisecond)
		done <- err
	}()
	select {
	case err := <-done:
		if err == nil {
			t.Fatal("expected a timeout")
		}
	case <-time.After(5 * time.Second):
		t.Fatal("dial hangs")
	}
}
