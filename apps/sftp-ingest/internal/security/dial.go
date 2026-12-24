package security

import (
	"fmt"
	"net"
	"os"
	"strconv"
	"strings"
	"time"

	gossh "golang.org/x/crypto/ssh"
)

func ParseAllowlist() []string {
	raw := os.Getenv("DOCUVATE_SFTP_PULL_HOST_ALLOWLIST")
	if raw == "" {
		return nil
	}
	var out []string
	for _, part := range strings.Split(raw, ",") {
		p := strings.TrimSpace(part)
		if p != "" {
			out = append(out, strings.ToLower(p))
		}
	}
	return out
}

func hostAllowedByName(host string, allowlist []string) bool {
	h := strings.ToLower(strings.TrimSpace(host))
	for _, a := range allowlist {
		if h == a || strings.HasSuffix(h, "."+a) {
			return true
		}
	}
	return false
}

// Ranges a hosted gateway must never reach besides loopback, link-local and private ones:
// "this network", carrier-grade NAT (also used by overlay VPNs such as NetBird or Tailscale),
// IETF protocol assignments, benchmarking and reserved space, and the IPv6 ranges that carry an IPv4
// address inside (NAT64, Teredo, 6to4).
var extraBlocked = mustCIDRs("0.0.0.0/8", "100.64.0.0/10", "192.0.0.0/24", "198.18.0.0/15", "240.0.0.0/4", "64:ff9b::/96", "64:ff9b:1::/48", "2001::/32", "2002::/16", "2001:db8::/32")

func mustCIDRs(cidrs ...string) []*net.IPNet {
	out := make([]*net.IPNet, 0, len(cidrs))
	for _, c := range cidrs {
		_, n, err := net.ParseCIDR(c)
		if err != nil {
			panic(err)
		}
		out = append(out, n)
	}
	return out
}

// PortAllowed accepts the SSH port and unprivileged ports; other well-known ports are refused so
// the gateway cannot be used to probe services such as SMTP or databases.
func PortAllowed(port int) bool {
	return port == 22 || (port >= 1024 && port <= 65535)
}

func isBlockedIP(ip net.IP) bool {
	if ip == nil {
		return true
	}
	if ip.IsUnspecified() {
		return true
	}
	for _, n := range extraBlocked {
		if n.Contains(ip) {
			return true
		}
	}
	if ip.IsLoopback() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsPrivate() {
		return true
	}
	if ip.IsMulticast() {
		return true
	}
	// Unique local IPv6 (fc00::/7)
	if len(ip) == net.IPv6len && ip[0]&0xfe == 0xfc {
		return true
	}
	return false
}

func ResolveDialAddr(host string, port int, allowlist []string) (string, error) {
	host = strings.TrimSpace(host)
	if host == "" {
		return "", fmt.Errorf("host required")
	}
	if !PortAllowed(port) {
		return "", fmt.Errorf("port not allowed")
	}
	allowedName := hostAllowedByName(host, allowlist)
	ips, err := net.LookupIP(host)
	if err != nil {
		return "", err
	}
	if len(ips) == 0 {
		return "", fmt.Errorf("host unresolved")
	}
	for _, ip := range ips {
		if isBlockedIP(ip) && !allowedName {
			return "", fmt.Errorf("host not allowed")
		}
	}
	return net.JoinHostPort(ips[0].String(), strconv.Itoa(port)), nil
}

// Limits for one pull operation. The customer's server may be slow or hostile: without them it
// could hold the gateway's connection open forever or send an endless directory listing.
const (
	dialTimeout          = 20 * time.Second
	operationTimeout     = 100 * time.Second // below the HTTP server's write timeout
	maxOperationReadSize = 64 << 20
)

type limitedConn struct {
	net.Conn
	remaining int64 // only the SSH transport's single reader touches it
}

func (c *limitedConn) Read(p []byte) (int, error) {
	if c.remaining <= 0 {
		return 0, fmt.Errorf("server sent too much data")
	}
	if int64(len(p)) > c.remaining {
		p = p[:c.remaining]
	}
	n, err := c.Conn.Read(p)
	c.remaining -= int64(n)
	return n, err
}

func DialSSH(addr string, config *gossh.ClientConfig) (*gossh.Client, error) {
	return dialSSH(addr, config, operationTimeout)
}

func dialSSH(addr string, config *gossh.ClientConfig, timeout time.Duration) (*gossh.Client, error) {
	dialer := &net.Dialer{Timeout: dialTimeout}
	raw, err := dialer.Dial("tcp", addr)
	if err != nil {
		return nil, err
	}
	if err := raw.SetDeadline(time.Now().Add(timeout)); err != nil {
		_ = raw.Close()
		return nil, err
	}
	conn := &limitedConn{Conn: raw, remaining: maxOperationReadSize}
	cc, chans, reqs, err := gossh.NewClientConn(conn, addr, config)
	if err != nil {
		_ = conn.Close()
		return nil, err
	}
	return gossh.NewClient(cc, chans, reqs), nil
}
