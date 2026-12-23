// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { DOCUMENT_LIST_DEFAULT_LIMIT } from '@docuvate/contracts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildSyntheticUser } from '../../../../packages/testing/src/factories/index.js';
import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('document list keyset pagination', () => {
  const pool = getIntegrationPool();
  const repo = new PgDocumentRepository(pool);
  let userId: string;

  beforeEach(async () => {
    userId = newIsolationUserId();
    const user = buildSyntheticUser({ id: userId });
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, user);
      const now = Date.now();
      for (let i = 0; i < 5; i += 1) {
        const id = randomUUID();
        const updatedAt = new Date(now - i * 60_000);
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, status, storage_key, mime_type, updated_at, created_at)
           VALUES ($1, $2, $3, $4, 'ready', $5, 'application/pdf', $6, $6)`,
          [id, userId, `doc-${String(i)}.pdf`, `Doc ${String(i)}`, `storage/${id}`, updatedAt]
        );
      }
    } finally {
      client.release();
    }
  });

  afterEach(async () => {
    await deleteSyntheticUser(pool, userId);
  });

  it('returns pages with stable ordering and cursor', async () => {
    const first = await repo.listPageForUser(userId, {
      limit: 2,
      sort: 'updatedAt',
      order: 'desc',
    });
    expect(first.entities).toHaveLength(2);
    expect(first.hasMore).toBe(true);
    expect(first.nextCursor).toBeTruthy();

    const second = await repo.listPageForUser(userId, {
      limit: 2,
      sort: 'updatedAt',
      order: 'desc',
      cursor: first.nextCursor ?? undefined,
    });
    expect(second.entities).toHaveLength(2);
    expect(second.hasMore).toBe(true);

    const ids = [...first.entities, ...second.entities].map((d) => d.id);
    expect(new Set(ids).size).toBe(4);

    const total = await repo.countForUser(userId, {});
    expect(total).toBe(5);
  });

  it('lists all rows when limit is not set on repository filters', async () => {
    const all = await repo.listForUser(userId, {});
    expect(all).toHaveLength(5);

    const page = await repo.listPageForUser(userId, { limit: DOCUMENT_LIST_DEFAULT_LIMIT });
    expect(page.entities.length).toBeLessThanOrEqual(DOCUMENT_LIST_DEFAULT_LIMIT);
  });

  it('pages stably for every sort field with id tie-breaker', async () => {
    const sorts: {
      sort: 'updatedAt' | 'createdAt' | 'title' | 'documentDate';
      order: 'asc' | 'desc';
    }[] = [
      { sort: 'updatedAt', order: 'desc' },
      { sort: 'createdAt', order: 'asc' },
      { sort: 'title', order: 'asc' },
      { sort: 'documentDate', order: 'desc' },
    ];

    for (const { sort, order } of sorts) {
      const first = await repo.listPageForUser(userId, { limit: 2, sort, order });
      expect(first.entities).toHaveLength(2);
      const second = await repo.listPageForUser(userId, {
        limit: 2,
        sort,
        order,
        cursor: first.nextCursor ?? undefined,
      });
      const ids = [...first.entities, ...second.entities].map((doc) => doc.id);
      expect(new Set(ids).size).toBe(4);
    }
  });

  it('neither skips nor repeats documents that share a timestamp or differ by microseconds', async () => {
    await pool.query(
      `UPDATE documents SET updated_at = '2026-12-01T10:00:00.123456Z', created_at = '2026-12-01T10:00:00.123456Z'
       WHERE user_id = $1`,
      [userId]
    );
    await pool.query(
      `UPDATE documents SET updated_at = '2026-12-01T10:00:00.123400Z', created_at = '2026-12-01T10:00:00.123400Z'
       WHERE user_id = $1 AND title = 'Doc 0'`,
      [userId]
    );
    for (const sort of ['updatedAt', 'createdAt'] as const) {
      for (const order of ['asc', 'desc'] as const) {
        const seen: string[] = [];
        let cursor: string | undefined;
        for (let page = 0; page < 10; page += 1) {
          const result = await repo.listPageForUser(userId, { limit: 1, sort, order, cursor });
          seen.push(...result.entities.map((d) => d.id));
          if (!result.nextCursor) break;
          cursor = result.nextCursor;
        }
        expect(seen, `${sort} ${order}`).toHaveLength(5);
        expect(new Set(seen).size, `${sort} ${order}`).toBe(5);
      }
    }
  });
});
