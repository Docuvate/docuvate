package httpadapter

import (
	"crypto/subtle"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"path"
	"strconv"
	"sync"
	"time"

	"github.com/docuvate/sftp-ingest/internal/adapters/pull"
)

const maxJSONBodyBytes = 1 << 20

// badPullRequest logs a request the gateway could not read (API and gateway out of step).
func badPullRequest(w http.ResponseWriter, r *http.Request, err error) {
	slog.Warn("sftp pull request rejected", "path", r.URL.Path, "error", err.Error())
	http.Error(w, "bad request", http.StatusBadRequest)
}

// pullFailed logs why a call to a customer's server failed (never credentials) and answers 502.
func pullFailed(w http.ResponseWriter, r *http.Request, op, host string, port int, err error) {
	slog.Warn("sftp pull failed", "op", op, "host", host, "port", port,
		"tenant", r.Header.Get(TenantHeader), "error", err.Error())
	http.Error(w, op+" failed", http.StatusBadGateway)
}

type pullProbeRequest struct {
	Host       string `json:"host"`
	Port       int    `json:"port"`
	Username   string `json:"username"`
	Password   string `json:"password"`
	PrivateKey string `json:"privateKey"`
}

// Host-key probes per tenant (keyed by tenant: every request comes from the API pod).
var probeLimiter = newIPRateLimiter(10, time.Minute)

func PullProbeHandler(apiKey string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tenant, release, ok := admitPull(w, r, apiKey)
		if !ok {
			return
		}
		defer release()
		if !probeLimiter.allow(tenant) {
			http.Error(w, "rate limited", http.StatusTooManyRequests)
			return
		}
		var body pullProbeRequest
		if err := decodeJSON(w, r, &body); err != nil {
			badPullRequest(w, r, err)
			return
		}
		fp, err := pull.ProbeHostKey(pull.Config{
			Host: body.Host, Port: body.Port, Username: body.Username,
			RemotePath: "/",
		})
		if err != nil {
			pullFailed(w, r, "probe", body.Host, body.Port, err)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]string{"hostKeyFingerprintSha256": fp})
	}
}

type pullListRequest struct {
	pullProbeRequest
	RemotePath         string `json:"remotePath"`
	HostKeyFingerprint string `json:"hostKeyFingerprint"`
	Limit              int    `json:"limit"`
}

func PullListHandler(apiKey string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		_, release, ok := admitPull(w, r, apiKey)
		if !ok {
			return
		}
		defer release()
		var body pullListRequest
		if err := decodeJSON(w, r, &body); err != nil {
			badPullRequest(w, r, err)
			return
		}
		limit := body.Limit
		if limit <= 0 {
			limit = 20
		}
		if limit > 500 {
			limit = 500
		}
		files, err := pull.ListFiles(pull.Config{
			Host: body.Host, Port: body.Port, Username: body.Username,
			Password: body.Password, PrivateKeyPEM: body.PrivateKey,
			RemotePath: body.RemotePath, HostKeyFingerprint: body.HostKeyFingerprint,
		}, limit)
		if err != nil {
			pullFailed(w, r, "list", body.Host, body.Port, err)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"files": files})
	}
}

type pullFetchRequest struct {
	pullListRequest
	Ref string `json:"ref"`
}

func PullFetchHandler(apiKey string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		_, release, ok := admitPull(w, r, apiKey)
		if !ok {
			return
		}
		defer release()
		var body pullFetchRequest
		if err := decodeJSON(w, r, &body); err != nil {
			badPullRequest(w, r, err)
			return
		}
		data, err := pull.FetchFile(pull.Config{
			Host: body.Host, Port: body.Port, Username: body.Username,
			Password: body.Password, PrivateKeyPEM: body.PrivateKey,
			RemotePath: body.RemotePath, HostKeyFingerprint: body.HostKeyFingerprint,
		}, body.Ref)
		if err != nil {
			pullFailed(w, r, "fetch", body.Host, body.Port, err)
			return
		}
		w.Header().Set("Content-Type", "application/octet-stream")
		w.Header().Set("Content-Length", strconv.Itoa(len(data)))
		_, _ = w.Write(data)
	}
}

type pullPostProcessRequest struct {
	pullListRequest
	Ref         string `json:"ref"`
	AfterImport string `json:"afterImport"`
	ArchivePath string `json:"archivePath"`
	Filename    string `json:"filename"`
}

func PullPostProcessHandler(apiKey string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		_, release, ok := admitPull(w, r, apiKey)
		if !ok {
			return
		}
		defer release()
		var body pullPostProcessRequest
		if err := decodeJSON(w, r, &body); err != nil {
			badPullRequest(w, r, err)
			return
		}
		cfg := pull.Config{
			Host: body.Host, Port: body.Port, Username: body.Username,
			Password: body.Password, PrivateKeyPEM: body.PrivateKey,
			RemotePath: body.RemotePath, HostKeyFingerprint: body.HostKeyFingerprint,
		}
		var err error
		if body.AfterImport == "move" {
			err = pull.MoveRemote(cfg, body.Ref, body.ArchivePath, path.Base(body.Filename))
		} else {
			err = pull.DeleteRemote(cfg, body.Ref)
		}
		if err != nil {
			pullFailed(w, r, "post-process", body.Host, body.Port, err)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func authorized(r *http.Request, apiKey string) bool {
	header := r.Header.Get("X-Docuvate-Api-Key")
	if header == "" {
		auth := r.Header.Get("Authorization")
		if len(auth) > 7 && auth[:7] == "Bearer " {
			header = auth[7:]
		}
	}
	if header == "" || apiKey == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(header), []byte(apiKey)) == 1
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dest interface{}) error {
	limited := http.MaxBytesReader(w, r.Body, maxJSONBodyBytes)
	dec := json.NewDecoder(limited)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dest); err != nil {
		return err
	}
	if dec.More() {
		return io.ErrUnexpectedEOF
	}
	return nil
}

type ipRateLimiter struct {
	mu      sync.Mutex
	max     int
	window  time.Duration
	buckets map[string]struct {
		count int
		until time.Time
	}
}

func newIPRateLimiter(max int, window time.Duration) *ipRateLimiter {
	return &ipRateLimiter{max: max, window: window, buckets: map[string]struct {
		count int
		until time.Time
	}{}}
}

func (l *ipRateLimiter) allow(ip string) bool {
	now := time.Now()
	l.mu.Lock()
	defer l.mu.Unlock()
	if len(l.buckets) > 10_000 {
		for k, v := range l.buckets {
			if now.After(v.until) {
				delete(l.buckets, k)
			}
		}
	}
	b, ok := l.buckets[ip]
	if !ok || now.After(b.until) {
		l.buckets[ip] = struct {
			count int
			until time.Time
		}{count: 1, until: now.Add(l.window)}
		return true
	}
	if b.count >= l.max {
		return false
	}
	b.count++
	l.buckets[ip] = b
	return true
}
