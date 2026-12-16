package security

import "testing"

func TestResolveDialAddrRejectsPrivateWithoutAllowlist(t *testing.T) {
	_, err := ResolveDialAddr("127.0.0.1", 22, nil)
	if err == nil {
		t.Fatal("expected loopback to be rejected")
	}
}

func TestResolveDialAddrRejectsHostedOnlyRanges(t *testing.T) {
	for _, host := range []string{"100.64.0.1", "100.127.255.254", "0.0.0.1", "198.18.0.1", "169.254.169.254", "::", "fd00::1", "192.0.0.8"} {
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
