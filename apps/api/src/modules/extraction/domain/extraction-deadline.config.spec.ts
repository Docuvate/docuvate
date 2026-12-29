// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import { extractionWorkerFetchTimeoutMs } from './extraction-deadline.config.js';
import { extractionStaleClaimSeconds } from './extraction-queue.config.js';

describe('extractionWorkerFetchTimeoutMs', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('waits longer than the worker may work, but not past the stale claim', () => {
    const workerDeadlineMs = 900_000;
    const timeout = extractionWorkerFetchTimeoutMs(workerDeadlineMs);
    expect(timeout).toBeGreaterThan(workerDeadlineMs);
    expect(timeout).toBeLessThan(extractionStaleClaimSeconds() * 1000);
  });

  it('honours an explicit limit', () => {
    vi.stubEnv('DOCUMENT_EXTRACTION_WORKER_TIMEOUT_MS', '5');
    expect(extractionWorkerFetchTimeoutMs(900_000)).toBe(5);
  });
});
