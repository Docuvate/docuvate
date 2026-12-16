package httpadapter

import (
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"
)

// TenantHeader names the tenant a pull request runs for. The API sets it from the connector
// installation's owner; sftp-ingest only uses it for fairness (limits and logs), never for access.
const TenantHeader = "X-Docuvate-Tenant"

// tenantGate bounds concurrent pull operations globally and per tenant, so one tenant with a slow
// or hostile server cannot occupy the gateway for everyone else.
type tenantGate struct {
	mu        sync.Mutex
	active    map[string]int
	total     int
	maxTotal  int
	maxTenant int
}

func newTenantGate(maxTotal, maxTenant int) *tenantGate {
	return &tenantGate{active: map[string]int{}, maxTotal: maxTotal, maxTenant: maxTenant}
}

func (g *tenantGate) acquire(tenant string) (func(), bool) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.total >= g.maxTotal || g.active[tenant] >= g.maxTenant {
		return nil, false
	}
	g.total++
	g.active[tenant]++
	var once sync.Once
	return func() {
		once.Do(func() {
			g.mu.Lock()
			defer g.mu.Unlock()
			g.total--
			g.active[tenant]--
			if g.active[tenant] <= 0 {
				delete(g.active, tenant)
			}
		})
	}, true
}

func envPositiveInt(key string, fallback int) int {
	if raw := strings.TrimSpace(os.Getenv(key)); raw != "" {
		if v, err := strconv.Atoi(raw); err == nil && v > 0 {
			return v
		}
	}
	return fallback
}

var pullGate = newTenantGate(
	envPositiveInt("DOCUVATE_SFTP_PULL_MAX_CONCURRENT", 16),
	envPositiveInt("DOCUVATE_SFTP_PULL_MAX_PER_TENANT", 2),
)

// admitPull checks the service key and the tenant, and reserves a pull slot for the tenant.
// On false the response has been written.
func admitPull(w http.ResponseWriter, r *http.Request, apiKey string) (string, func(), bool) {
	if !authorized(r, apiKey) {
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return "", nil, false
	}
	tenant := strings.TrimSpace(r.Header.Get(TenantHeader))
	if tenant == "" || len(tenant) > 128 {
		http.Error(w, "tenant required", http.StatusBadRequest)
		return "", nil, false
	}
	release, ok := pullGate.acquire(tenant)
	if !ok {
		http.Error(w, "busy", http.StatusTooManyRequests)
		return "", nil, false
	}
	return tenant, release, true
}
