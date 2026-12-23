// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildSyntheticUser } from '../../../../packages/testing/src/factories/index.js';
import { PgUserAdministrationAdapter } from '../../src/modules/admin/infrastructure/pg-user-administration.adapter.js';
import { getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('user directory pagination', () => {
  const pool = getIntegrationPool();
  const adapter = new PgUserAdministrationAdapter(pool);
  let ids: string[];
  let search: string;

  beforeEach(async () => {
    ids = [newIsolationUserId(), newIsolationUserId(), newIsolationUserId()];
    search = `samemoment-${ids[0] ?? ''}`;
    const client = await pool.connect();
    try {
      for (const id of ids) await insertSyntheticUser(client, buildSyntheticUser({ id }));
      await client.query(
        `UPDATE "user" SET name = $2, "createdAt" = '2026-12-01T10:00:00.123456Z' WHERE id = ANY($1)`,
        [ids, search]
      );
    } finally {
      client.release();
    }
  });

  afterEach(async () => {
    for (const id of ids) await deleteSyntheticUser(pool, id);
  });

  it('does not skip people created in the same moment', async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 6; page += 1) {
      const result = await adapter.listUsers({ limit: 1, cursor, search });
      seen.push(...result.users.map((u) => u.id));
      if (!result.nextCursor) break;
      cursor = result.nextCursor;
    }
    expect(seen.sort()).toEqual([...ids].sort());
  });
});
