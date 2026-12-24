package sftpadapter

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"fmt"
	"io"
	"log/slog"
	"math"
	"net"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	gliderssh "github.com/gliderlabs/ssh"
	"github.com/pkg/sftp"
	gossh "golang.org/x/crypto/ssh"

	"github.com/docuvate/sftp-ingest/internal/ports"
	"github.com/docuvate/sftp-ingest/internal/security"
)

type ctxKey string

const (
	ctxAccountID ctxKey = "accountID"
	ctxUserNorm  ctxKey = "usernameNorm"
	// Closes the connection unless the login finishes in time.
	ctxLoginTimer ctxKey = "loginTimer"
)

const (
	// A connection that has not opened its SFTP session by then is closed.
	loginTimeout = time.Minute
	// Files and folders one account may have waiting.
	maxPendingEntries = 10_000
	// Finished files read into memory at the same time, over all accounts.
	maxConcurrentIngests = 3
	// Refused connections and locked logins recorded per address and minute.
	refusalAuditsPerMinute = 10
)

type Config struct {
	ListenAddr                string
	HostKeyPath               string
	DataDir                   string
	MaxFileBytes              int64
	MaxPendingBytesPerAccount int64
	MaxConnections            int
	MaxConnectionsPerIP       int
	MaxSessionsPerAccount     int
	Limiter                   *security.Limiter
}

type Server struct {
	cfg    Config
	creds  ports.CredentialStorePort
	ingest ports.IngestPort
	audit  ports.AuditPort
	logger *slog.Logger
	signer gossh.Signer
	conns  *connTracker
	usage  *accountUsage
	slots  *ingestSlots
	// Bounds audit records an unauthenticated peer can cause.
	refusals *security.Limiter
}

func NewServer(cfg Config, creds ports.CredentialStorePort, ingest ports.IngestPort, audit ports.AuditPort, logger *slog.Logger) (*Server, error) {
	info, err := EnsureHostKey(cfg.HostKeyPath)
	if err != nil {
		return nil, err
	}
	keyBytes, err := os.ReadFile(cfg.HostKeyPath)
	if err != nil {
		return nil, err
	}
	signer, err := gossh.ParsePrivateKey(keyBytes)
	if err != nil {
		return nil, err
	}
	logger.Info("sftp host key ready", "fingerprintSha256", info.FingerprintSHA256)
	if cfg.Limiter == nil {
		cfg.Limiter = security.NewLimiter(security.DefaultConfig())
	}
	if cfg.MaxConnections <= 0 {
		cfg.MaxConnections = 64
	}
	if cfg.MaxConnectionsPerIP <= 0 {
		cfg.MaxConnectionsPerIP = 8
	}
	if cfg.MaxSessionsPerAccount <= 0 {
		cfg.MaxSessionsPerAccount = 4
	}
	return &Server{
		cfg: cfg, creds: creds, ingest: ingest, audit: audit, logger: logger, signer: signer,
		conns:    newConnTracker(cfg.MaxConnections, cfg.MaxConnectionsPerIP, cfg.MaxSessionsPerAccount),
		usage:    newAccountUsage(),
		slots:    newIngestSlots(maxConcurrentIngests),
		refusals: security.NewLimiter(security.Config{IPAttemptsPerMinute: refusalAuditsPerMinute}),
	}, nil
}

func (s *Server) HostKeyFingerprint() ports.HostKeyInfo {
	return ports.HostKeyInfo{FingerprintSHA256: security.FingerprintSHA256(s.signer.PublicKey())}
}

func (s *Server) ListenAndServe(ctx context.Context) error {
	server := gliderssh.Server{
		Addr:             s.cfg.ListenAddr,
		Handler:          func(sess gliderssh.Session) { _ = sess.Exit(1) },
		PasswordHandler:  s.passwordHandler,
		PublicKeyHandler: s.publicKeyHandler,
		MaxTimeout:       30 * time.Minute,
		IdleTimeout:      5 * time.Minute,
		// Bounded connections overall and per source address, checked before authentication, so
		// one tenant or attacker cannot exhaust the server for every other tenant's scanners.
		ConnCallback: func(ctx gliderssh.Context, conn net.Conn) net.Conn {
			tracked, ok := s.conns.admit(conn)
			if !ok {
				s.recordAudit("sftp.connection_refused", "", hostOnly(conn.RemoteAddr()), "")
				return nil
			}
			ctx.SetValue(ctxLoginTimer, time.AfterFunc(loginTimeout, func() { _ = tracked.Close() }))
			return tracked
		},
		RequestHandlers: map[string]gliderssh.RequestHandler{
			"tcpip-forward":                   denyForwardRequest,
			"direct-tcpip":                    denyForwardRequest,
			"streamlocal-forward@openssh.com": denyForwardRequest,
		},
		SessionRequestCallback: func(_ gliderssh.Session, requestType string) bool {
			switch requestType {
			case "shell", "exec", "pty-req":
				return false
			default:
				return true
			}
		},
	}
	server.AddHostKey(s.signer)
	server.SubsystemHandlers = map[string]gliderssh.SubsystemHandler{
		"sftp": s.handleSftp,
	}
	go func() {
		<-ctx.Done()
		_ = server.Shutdown(context.Background())
	}()
	return server.ListenAndServe()
}

func (s *Server) handleSftp(sess gliderssh.Session) {
	accountID, _ := sess.Context().Value(ctxAccountID).(string)
	if accountID == "" {
		_ = sess.Exit(1)
		return
	}
	lockKey, _ := sess.Context().Value(ctxUserNorm).(string)
	now := time.Now()
	outcome := s.cfg.Limiter.RecordLogin(lockKey, true, now)
	if outcome == security.OutcomeLocked {
		s.recordAudit("sftp.login_locked", sess.User(), remoteAddr(sess), accountID)
		_ = sess.Exit(1)
		return
	}
	release, ok := s.conns.openSession(accountID)
	if !ok {
		s.recordAudit("sftp.session_limit", sess.User(), remoteAddr(sess), accountID)
		_ = sess.Exit(1)
		return
	}
	defer release()
	if timer, ok := sess.Context().Value(ctxLoginTimer).(*time.Timer); ok {
		timer.Stop()
	}
	s.recordAudit("sftp.login_ok", sess.User(), remoteAddr(sess), accountID)
	root := filepath.Join(s.cfg.DataDir, accountID)
	_ = os.MkdirAll(root, 0o700)
	_ = os.MkdirAll(filepath.Join(root, "failed"), 0o700)
	handlers := sftp.Handlers{
		FileGet:  uploadOnlyDeny{},
		FilePut:  writeRoot{root: root, server: s, accountID: accountID},
		FileCmd:  cmdRoot{root: root, server: s, accountID: accountID},
		FileList: uploadOnlyDeny{},
	}
	server := sftp.NewRequestServer(sess, handlers)
	_ = server.Serve()
	_ = server.Close()
}

func denyForwardRequest(_ gliderssh.Context, _ *gliderssh.Server, _ *gossh.Request) (bool, []byte) {
	return false, nil
}

type uploadOnlyDeny struct{}

func (uploadOnlyDeny) Fileread(_ *sftp.Request) (io.ReaderAt, error) {
	return nil, os.ErrPermission
}

func (uploadOnlyDeny) Filelist(_ *sftp.Request) (sftp.ListerAt, error) {
	return nil, os.ErrPermission
}

func (s *Server) passwordHandler(ctx gliderssh.Context, password string) bool {
	return s.attemptLogin(ctx, password, "", true)
}

func (s *Server) publicKeyHandler(ctx gliderssh.Context, key gliderssh.PublicKey) bool {
	return s.attemptLogin(ctx, "", string(gossh.MarshalAuthorizedKey(key)), false)
}

func (s *Server) attemptLogin(ctx gliderssh.Context, password, publicKey string, recordFailures bool) bool {
	ip := remoteIP(ctx)
	now := time.Now()
	// Lockouts are per username and source address: failed attempts from elsewhere must not lock
	// out the tenant's own scanner (that would be a cross-tenant denial of service).
	username := security.LockoutKey(ctx.User(), ip)
	if !s.cfg.Limiter.CheckIP(ip, now) {
		s.recordAudit("sftp.login_locked", ctx.User(), ip, "")
		return false
	}
	if s.cfg.Limiter.CheckAccount(username, now) {
		s.recordAudit("sftp.login_locked", ctx.User(), ip, "")
		return false
	}
	authResult, err := s.creds.Authenticate(context.Background(), ports.AuthRequest{
		Username:  ctx.User(),
		Password:  password,
		PublicKey: publicKey,
		ClientIP:  ip,
	})
	ok := err == nil
	if !ok {
		if recordFailures {
			outcome := s.cfg.Limiter.RecordLogin(username, false, now)
			if outcome == security.OutcomeLocked {
				s.recordAudit("sftp.login_locked", ctx.User(), ip, authResult.AccountID)
			} else {
				s.recordAudit("sftp.login_failed", ctx.User(), ip, authResult.AccountID)
			}
		}
		return false
	}
	ctx.SetValue(ctxAccountID, authResult.AccountID)
	ctx.SetValue(ctxUserNorm, username)
	return true
}

func (s *Server) recordAudit(kind, username, ip, accountID string) {
	if s.audit == nil {
		return
	}
	if (kind == "sftp.connection_refused" || kind == "sftp.login_locked") &&
		!s.refusals.CheckIP(kind+"@"+ip, time.Now()) {
		return
	}
	_ = s.audit.Record(context.Background(), ports.AuditEvent{
		Kind: kind, Username: username, ClientIP: ip, AccountID: accountID,
	})
}

func remoteIP(ctx gliderssh.Context) string {
	return remoteAddr(ctx)
}

func remoteAddr(addr interface{ RemoteAddr() net.Addr }) string {
	host, _, err := net.SplitHostPort(addr.RemoteAddr().String())
	if err != nil {
		return addr.RemoteAddr().String()
	}
	return host
}

type writeRoot struct {
	root      string
	server    *Server
	accountID string
}

func (w writeRoot) Filewrite(req *sftp.Request) (io.WriterAt, error) {
	path, err := security.SafeUploadPath(w.root, req.Filepath)
	if err != nil {
		return nil, err
	}
	if err := w.server.ensureQuota(w.accountID, w.root); err != nil {
		return nil, os.ErrPermission
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, err
	}
	if err := security.RejectSymlinkPath(path); err != nil {
		return nil, err
	}
	file, err := os.OpenFile(path, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o600)
	if err != nil {
		return nil, err
	}
	return &closeTrackWriter{
		File:       file,
		path:       path,
		remotePath: req.Filepath,
		server:     w.server,
		accountID:  w.accountID,
	}, nil
}

type closeTrackWriter struct {
	*os.File
	path       string
	remotePath string
	server     *Server
	accountID  string
	mu         sync.Mutex // the SFTP server writes one file from several goroutines
	written    int64
}

// reserve accepts a write that ends at end, within the file and the account limit.
func (w *closeTrackWriter) reserve(end int64) bool {
	w.mu.Lock()
	defer w.mu.Unlock()
	if max := w.server.cfg.MaxFileBytes; max > 0 && end > max {
		return false
	}
	if end <= w.written {
		return true
	}
	if !w.server.usage.grow(w.accountID, end-w.written, w.server.cfg.MaxPendingBytesPerAccount) {
		return false
	}
	w.written = end
	return true
}

func (w *closeTrackWriter) WriteAt(p []byte, off int64) (int, error) {
	if off < 0 || off > math.MaxInt64-int64(len(p)) || !w.reserve(off+int64(len(p))) {
		return 0, os.ErrPermission
	}
	return w.File.WriteAt(p, off)
}

func (w *closeTrackWriter) Close() error {
	if err := w.File.Close(); err != nil {
		return err
	}
	go w.server.finalizeUpload(w.accountID, w.path, w.remotePath)
	return nil
}

type cmdRoot struct {
	root      string
	server    *Server
	accountID string
}

func (c cmdRoot) Filecmd(req *sftp.Request) error {
	switch req.Method {
	case "Rename":
		oldPath, err := security.SafeUploadPath(c.root, req.Filepath)
		if err != nil {
			return err
		}
		newPath, err := security.SafeUploadPath(c.root, req.Target)
		if err != nil {
			return err
		}
		if err := os.Rename(oldPath, newPath); err != nil {
			return err
		}
		go c.server.finalizeUpload(c.accountID, newPath, req.Target)
		return nil
	case "Remove", "Setstat", "Mkdir", "Rmdir":
		return os.ErrPermission
	default:
		return os.ErrPermission
	}
}

func (s *Server) ensureQuota(accountID, root string) error {
	s.cleanupFailedOlderThan(root, 7*24*time.Hour)
	var total int64
	entries := 0
	_ = filepath.WalkDir(root, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if entries++; entries >= maxPendingEntries {
			return filepath.SkipAll
		}
		if d.IsDir() {
			return nil
		}
		info, err := d.Info()
		if err != nil {
			return nil
		}
		total += info.Size()
		return nil
	})
	if entries >= maxPendingEntries {
		return os.ErrPermission
	}
	if max := s.cfg.MaxPendingBytesPerAccount; max > 0 && total >= max {
		return os.ErrPermission
	}
	s.usage.set(accountID, total)
	return nil
}

func (s *Server) cleanupFailedOlderThan(root string, maxAge time.Duration) {
	failedDir := filepath.Join(root, "failed")
	cutoff := time.Now().Add(-maxAge)
	entries, err := os.ReadDir(failedDir)
	if err != nil {
		return
	}
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		if info.ModTime().Before(cutoff) {
			_ = os.Remove(filepath.Join(failedDir, e.Name()))
		}
	}
}

func (s *Server) finalizeUpload(accountID, path, remotePath string) {
	name := filepath.Base(path)
	if isTemporaryName(name) {
		return
	}
	time.Sleep(500 * time.Millisecond)
	info1, err := os.Stat(path)
	if err != nil {
		return
	}
	size1 := info1.Size()
	time.Sleep(400 * time.Millisecond)
	info2, err := os.Stat(path)
	if err != nil || info2.Size() != size1 {
		return
	}
	max := s.cfg.MaxFileBytes
	if max > 0 && size1 > max {
		_ = s.moveFailed(accountID, path)
		return
	}
	release := s.slots.acquire(accountID)
	defer release()
	content, err := os.ReadFile(path)
	if err != nil {
		return
	}
	if int64(len(content)) != size1 {
		return // written again while waiting for a slot; that upload finalizes itself
	}
	result, err := s.ingest.Ingest(context.Background(), ports.IngestRequest{
		AccountID:  accountID,
		Filename:   name,
		RemotePath: remotePath,
		Content:    content,
	})
	if err != nil || result.Rejected {
		_ = s.moveFailed(accountID, path)
		return
	}
	_ = os.Remove(path)
}

// moveFailed collects files that were not taken over in one folder per account, whatever folder
// they were uploaded to, so that cleanupFailedOlderThan finds them.
func (s *Server) moveFailed(accountID, path string) error {
	failedDir := filepath.Join(s.cfg.DataDir, accountID, "failed")
	_ = os.MkdirAll(failedDir, 0o700)
	base := filepath.Base(path)
	dest := filepath.Join(failedDir, base)
	if _, err := os.Stat(dest); err == nil {
		dest = filepath.Join(failedDir, fmt.Sprintf("%d-%s", time.Now().UnixNano(), base))
	}
	return os.Rename(path, dest)
}

func isTemporaryName(name string) bool {
	lower := strings.ToLower(name)
	return strings.HasSuffix(lower, ".tmp") || strings.HasSuffix(lower, ".part") || strings.HasSuffix(lower, "~")
}

func EnsureHostKey(path string) (ports.HostKeyInfo, error) {
	if _, err := os.Stat(path); err == nil {
		keyBytes, err := os.ReadFile(path)
		if err != nil {
			return ports.HostKeyInfo{}, err
		}
		signer, err := gossh.ParsePrivateKey(keyBytes)
		if err != nil {
			return ports.HostKeyInfo{}, err
		}
		return ports.HostKeyInfo{FingerprintSHA256: security.FingerprintSHA256(signer.PublicKey())}, nil
	}
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return ports.HostKeyInfo{}, err
	}
	block, err := x509.MarshalPKCS8PrivateKey(priv)
	if err != nil {
		return ports.HostKeyInfo{}, err
	}
	pemBytes := pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: block})
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return ports.HostKeyInfo{}, err
	}
	if err := os.WriteFile(path, pemBytes, 0o600); err != nil {
		return ports.HostKeyInfo{}, err
	}
	sshPub, err := gossh.NewPublicKey(pub)
	if err != nil {
		return ports.HostKeyInfo{}, err
	}
	return ports.HostKeyInfo{FingerprintSHA256: security.FingerprintSHA256(sshPub)}, nil
}
