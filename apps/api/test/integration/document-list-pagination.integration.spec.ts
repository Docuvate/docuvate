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

  it('returns every document created within one millisecond', async () => {
    for (let i = 0; i < 12; i += 1) {
      const id = randomUUID();
      const at = `2026-12-01T10:00:00.123${String(100 + i)}Z`;
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, title, status, storage_key, mime_type, updated_at, created_at)
         VALUES ($1, $2, 'burst.pdf', 'Burst', 'ready', $3, 'application/pdf', $4, $4)`,
        [id, userId, `storage/${id}`, at]
      );
    }
    for (const sort of ['createdAt', 'updatedAt'] as const) {
      for (const order of ['asc', 'desc'] as const) {
        const seen: string[] = [];
        let cursor: string | undefined;
        do {
          const page = await repo.listPageForUser(userId, { limit: 5, sort, order, cursor });
          seen.push(...page.entities.map((d) => d.id));
          cursor = page.nextCursor ?? undefined;
        } while (cursor);
        expect(seen).toHaveLength(17);
        expect(new Set(seen).size).toBe(17);
      }
    }
  });

  it('carries field values and page count only when asked', async () => {
    const [first] = (await repo.listPageForUser(userId, { limit: 1 })).entities;
    await pool.query(
      `INSERT INTO document_field_values (document_id, field_storage_key, value_text, user_confirmed)
       VALUES ($1, 'global:vendor', 'Muster GmbH', true)`,
      [first.id]
    );
    const [plain] = (await repo.listPageForUser(userId, { limit: 1 })).entities;
    expect(plain.extraction?.fields ?? []).toEqual([]);
    const [full] = (await repo.listPageForUser(userId, { limit: 1, includeFields: true })).entities;
    expect(full.extraction?.fields).toEqual([
      { key: 'global:vendor', value: 'Muster GmbH', userConfirmed: true },
    ]);
    expect(full.pageCount).toBeNull();
  });
});
