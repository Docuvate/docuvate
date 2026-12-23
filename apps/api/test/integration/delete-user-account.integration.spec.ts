// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { deleteUserAccount } from '../../src/modules/admin/application/delete-user-account.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('deleting a user account (Testcontainers Postgres)', () => {
  const pool = getIntegrationPool();
  const gone = newIsolationUserId();
  const stays = newIsolationUserId();

  /** Rows per table that name the user, over every table with a user column. */
  async function rowsOf(userId: string): Promise<Record<string, number>> {
    const columns = await pool.query<{ table_name: string; column_name: string }>(
      `SELECT c.table_name, c.column_name FROM information_schema.columns c
       JOIN information_schema.tables t USING (table_schema, table_name)
       WHERE c.table_schema = 'public' AND t.table_type = 'BASE TABLE'
         AND c.column_name IN ('user_id', 'userId', 'owner_user_id')`
    );
    const out: Record<string, number> = {};
    for (const { table_name: table, column_name: column } of columns.rows) {
      const result = await pool.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM "${table}" WHERE "${column}"::text = $1`,
        [userId]
      );
      if (result.rows[0]?.n) out[table] = result.rows[0].n;
    }
    return out;
  }

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      for (const id of [gone, stays]) {
        await insertSyntheticUser(client, { id, name: 'D', email: `${id}@example.test` });
        await client.query(
          `INSERT INTO documents (id, user_id, filename, mime_type, storage_key, preview_storage_key, status)
           VALUES ($1, $2, 'a.docx', 'application/pdf', $3, $4, 'ready')`,
          [randomUUID(), id, `${id}/original`, `${id}/preview`]
        );
        await client.query(`INSERT INTO folders (id, user_id, name) VALUES ($1, $2, 'Ordner')`, [
          randomUUID(),
          id,
        ]);
      }
    } finally {
      client.release();
    }
  }, 60_000);

  afterAll(async () => {
    await deleteSyntheticUser(pool, stays);
    await closeIntegrationPool();
  });

  it('removes every row and stored file of that user and nothing of anyone else', async () => {
    const before = await rowsOf(stays);
    expect((await rowsOf(gone)).documents).toBe(1);
    const deleted: string[] = [];
    const storage = {
      deleteObject: (key: string) => {
        deleted.push(key);
        return key.endsWith('preview')
          ? Promise.reject(new Error('storage away'))
          : Promise.resolve();
      },
    };
    expect(await deleteUserAccount(pool, storage, gone)).toBe(true);
    expect(await rowsOf(gone)).toEqual({});
    expect(deleted.sort()).toEqual([`${gone}/original`, `${gone}/preview`]);
    expect(await rowsOf(stays)).toEqual(before);
    expect(await deleteUserAccount(pool, storage, gone)).toBe(false);
  });
});
