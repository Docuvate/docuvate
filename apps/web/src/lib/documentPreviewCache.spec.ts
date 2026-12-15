// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { clearDocumentPreviewCache, fetchDocumentPreviewBuffer } from './documentPreviewCache';

const blobOf = (bytes: number) => new Blob([new Uint8Array(bytes)]);

describe('fetchDocumentPreviewBuffer', () => {
  beforeEach(() => {
    clearDocumentPreviewCache();
  });

  it('does not cache a failed request, so the next call can succeed', async () => {
    const fetchBlob = vi
      .fn<() => Promise<Blob>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(blobOf(10));
    await expect(fetchDocumentPreviewBuffer('d1', fetchBlob)).rejects.toThrow('network');
    const buffer = await fetchDocumentPreviewBuffer('d1', fetchBlob);
    expect(buffer.byteLength).toBe(10);
  });

  it('shares one request between concurrent callers and refetches a detached buffer', async () => {
    const fetchBlob = vi.fn(() => Promise.resolve(blobOf(8)));
    const [a, b] = await Promise.all([
      fetchDocumentPreviewBuffer('d2', fetchBlob),
      fetchDocumentPreviewBuffer('d2', fetchBlob),
    ]);
    expect(a).toBe(b);
    expect(fetchBlob).toHaveBeenCalledTimes(1);
    structuredClone(a, { transfer: [a] }); // detaches the cached buffer
    const again = await fetchDocumentPreviewBuffer('d2', fetchBlob);
    expect(again.byteLength).toBe(8);
    expect(fetchBlob).toHaveBeenCalledTimes(2);
  });
});
