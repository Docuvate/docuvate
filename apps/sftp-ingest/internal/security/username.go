package security

import "strings"

func NormalizeUsername(username string) string {
	return strings.ToLower(strings.TrimSpace(username))
}

// LockoutKey scopes login failures to a username and the address they came from.
func LockoutKey(username, ip string) string {
	return NormalizeUsername(username) + "@" + strings.TrimSpace(ip)
}
