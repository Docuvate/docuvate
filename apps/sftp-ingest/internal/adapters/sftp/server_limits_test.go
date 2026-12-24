package sftpadapter

import (
	"context"
	"io"
	"log/slog"
	"os"
	"path/filepath"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/pkg/sftp"

	"github.com/docuvate/sftp-ingest/internal/ports"
)

type fakeIngest struct {
	running, peak, calls atomic.Int32
	reject               bool
}

func (f *fakeIngest) Ingest(context.Context, ports.IngestRequest) (ports.IngestResult, error) {
	if now := f.running.Add(1); now > f.peak.Load() {
		f.peak.Store(now)
	}
	time.Sleep(20 * time.Millisecond)
	f.running.Add(-1)
	f.calls.Add(1)
	return ports.IngestResult{Rejected: f.reject}, nil
}

func testServer(t *testing.T, ingest ports.IngestPort, maxFile, maxPending int64) *Server {
	t.Helper()
	dir := t.TempDir()
	s, err := NewServer(Config{
		HostKeyPath: filepath.Join(dir, "host_key"), DataDir: filepath.Join(dir, "staging"),
		MaxFileBytes: maxFile, MaxPendingBytesPerAccount: maxPending,
	}, nil, ingest, nil, slog.New(slog.NewTextHandler(io.Discard, nil)))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func open(t *testing.T, s *Server, account, name string) io.WriterAt {
	t.Helper()
	root := filepath.Join(s.cfg.DataDir, account)
	w, err := writeRoot{root: root, server: s, accountID: account}.Filewrite(&sftp.Request{Filepath: name})
	if err != nil {
		t.Fatalf("open %s: %v", name, err)
	}
	return w
}

func TestPendingLimitCoversFilesOpenedTogether(t *testing.T) {
	s := testServer(t, &fakeIngest{}, 100, 150)
	a, b := open(t, s, "acct", "/a.part"), open(t, s, "acct", "/b.part")
	other := open(t, s, "other", "/c.part")
	if _, err := a.WriteAt(make([]byte, 100), 0); err != nil {
		t.Fatal(err)
	}
	if _, err := a.WriteAt(make([]byte, 100), 0); err != nil {
		t.Fatalf("rewriting the same bytes must not count twice: %v", err)
	}
	if _, err := b.WriteAt(make([]byte, 50), 0); err != nil {
		t.Fatal(err)
	}
	if _, err := b.WriteAt(make([]byte, 1), 50); err == nil {
		t.Fatal("account limit not enforced across open files")
	}
	if _, err := other.WriteAt(make([]byte, 100), 0); err != nil {
		t.Fatalf("other account affected: %v", err)
	}
}

func TestFileLimit(t *testing.T) {
	s := testServer(t, &fakeIngest{}, 100, 0)
	w := open(t, s, "acct", "/a.part")
	if _, err := w.WriteAt(make([]byte, 1), 100); err == nil {
		t.Fatal("file limit not enforced")
	}
	if _, err := w.WriteAt(make([]byte, 10), 1<<63-5); err == nil {
		t.Fatal("offset overflow accepted")
	}
}

func TestIngestsWaitForASlot(t *testing.T) {
	s := testServer(t, &fakeIngest{}, 0, 0)
	ingest := &fakeIngest{}
	s.ingest = ingest
	var wg sync.WaitGroup
	for _, account := range []string{"a", "b", "c", "d", "e", "f"} {
		root := filepath.Join(s.cfg.DataDir, account)
		if err := os.MkdirAll(root, 0o700); err != nil {
			t.Fatal(err)
		}
		for _, name := range []string{"1.pdf", "2.pdf"} {
			path := filepath.Join(root, name)
			if err := os.WriteFile(path, []byte("%PDF"), 0o600); err != nil {
				t.Fatal(err)
			}
			wg.Add(1)
			go func() {
				defer wg.Done()
				s.finalizeUpload(account, path, "/"+name)
			}()
		}
	}
	wg.Wait()
	if ingest.calls.Load() != 12 || ingest.peak.Load() > maxConcurrentIngests {
		t.Fatalf("calls=%d peak=%d", ingest.calls.Load(), ingest.peak.Load())
	}
	if len(s.slots.accounts) != 0 {
		t.Fatal("account slots leaked")
	}
}

func TestRejectedFileFromSubfolderLandsInAccountsFailedFolder(t *testing.T) {
	s := testServer(t, &fakeIngest{reject: true}, 0, 0)
	w := open(t, s, "acct", "/scans/today/a.pdf")
	if _, err := w.WriteAt([]byte("x"), 0); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(s.cfg.DataDir, "acct", "scans", "today", "a.pdf")
	s.finalizeUpload("acct", path, "/scans/today/a.pdf")
	if _, err := os.Stat(filepath.Join(s.cfg.DataDir, "acct", "failed", "a.pdf")); err != nil {
		t.Fatal(err)
	}
}
