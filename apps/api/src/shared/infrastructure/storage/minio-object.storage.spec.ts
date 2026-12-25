// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { beforeEach, describe, expect, it, vi } from 'vitest';

const client = vi.hoisted(() => ({
  getBucketVersioning: vi.fn(),
  listObjects: vi.fn(),
  removeObject: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('minio', () => ({
  Client: function Client() {
    return client;
  },
}));

import { MinioObjectStorage } from './minio-object.storage.js';

describe('MinioObjectStorage.deleteObject', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('removes the file from a bucket without versions', async () => {
    client.getBucketVersioning.mockResolvedValue('');
    await new MinioObjectStorage().deleteObject('a/k');
    expect(client.removeObject.mock.calls).toEqual([['documents', 'a/k']]);
  });

  it('removes every version of this file only', async () => {
    client.getBucketVersioning.mockResolvedValue({ Status: 'Enabled' });
    client.listObjects.mockReturnValue([
      { name: 'a/k', versionId: 'v2' },
      { name: 'a/k', versionId: 'v1' },
      { name: 'a/k2', versionId: 'v3' },
    ]);
    await new MinioObjectStorage().deleteObject('a/k');
    expect(client.removeObject.mock.calls).toEqual([
      ['documents', 'a/k', { versionId: 'v2' }],
      ['documents', 'a/k', { versionId: 'v1' }],
    ]);
  });

  it('asks again after the storage did not answer', async () => {
    const storage = new MinioObjectStorage();
    client.getBucketVersioning.mockRejectedValueOnce(new Error('down')).mockResolvedValue('');
    await expect(storage.deleteObject('a/k')).rejects.toThrow('down');
    await storage.deleteObject('a/k');
    expect(client.removeObject).toHaveBeenCalledTimes(1);
  });
});
