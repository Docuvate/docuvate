// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  runWithDatabaseSession,
  SessionPool,
  tenantSession,
} from '../../src/shared/infrastructure/database/request-database-session.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

/** Queries without any filter of their own: what they return is what the database lets through. */
describe('a query for one tenant reaches no other tenant', () => {
  const pool = new SessionPool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const own = newIsolationUserId();
  const other = newIsolationUserId();
  const documents = { [own]: randomUUID(), [other]: randomUUID() };
  const as = <T>(tenantId: string, run: () => Promise<T>) =>
    runWithDatabaseSession(tenantSession(tenantId), run);
  const ids = async (sql: string) =>
    (await pool.query<{ id: string }>(sql)).rows.map((row) => row.id);

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      for (const id of [own, other]) {
        await insertSyntheticUser(client, { id, name: id, email: `${id}@example.test` });
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
           VALUES ($1, $2, 'x.pdf', 'x', 'application/pdf', $3, 'ready')`,
          [documents[id], id, `k/${documents[id]}`]
        );
        await client.query(
          `INSERT INTO folders (id, user_id, name) VALUES (gen_random_uuid(), $1, 'x')`,
          [id]
        );
        const tag = await client.query<{ id: string }>(
          `INSERT INTO tags (id, user_id, name) VALUES (gen_random_uuid(), $1, 'x') RETURNING id`,
          [id]
        );
        await client.query(`INSERT INTO document_tags (document_id, tag_id) VALUES ($1, $2)`, [
          documents[id],
          tag.rows[0].id,
        ]);
        await client.query(
          `INSERT INTO document_text_chunks (document_id, chunk_index, body) VALUES ($1, 0, 'x')`,
          [documents[id]]
        );
      }
    } finally {
      client.release();
    }
  });

  afterAll(async () => {
    await deleteSyntheticUser(pool, own);
    await deleteSyntheticUser(pool, other);
    await pool.end();
  });

  it.each([
    ['documents', 'SELECT user_id AS id FROM documents'],
    ['folders', 'SELECT user_id AS id FROM folders'],
    ['tags', 'SELECT user_id AS id FROM tags'],
  ])('%s', async (_table, sql) => {
    expect(new Set(await as(own, () => ids(sql)))).toEqual(new Set([own]));
    expect(await ids(sql)).toEqual(expect.arrayContaining([own, other]));
  });

  it.each(['document_tags', 'document_text_chunks'])('%s, by its document', async (table) => {
    const join = table === 'document_text_chunks' ? 'JOIN documents d ON d.id = document_id' : '';
    const sql = `SELECT document_id AS id FROM ${table} ${join}`;
    expect(await as(own, () => ids(sql))).toEqual([documents[own]]);
    expect(await ids(sql)).toEqual(expect.arrayContaining(Object.values(documents)));
  });

  it('every table of the migration is bound, also for the owner of the tables', async () => {
    const { rows } = await pool.query<{ forced: boolean }>(
      `SELECT c.relrowsecurity AND c.relforcerowsecurity AS forced
         FROM pg_policy p JOIN pg_class c ON c.oid = p.polrelid
        WHERE p.polname = 'tenant_isolation'`
    );
    expect(rows).toHaveLength(20);
    expect(rows.every((row) => row.forced)).toBe(true);
  });

  it('neither changes nor writes rows of another tenant', async () => {
    const changed = await as(own, () =>
      pool.query(`UPDATE documents SET title = 'y' WHERE id = $1`, [documents[other]])
    );
    expect(changed.rowCount).toBe(0);
    await expect(
      as(own, () =>
        pool.query(`INSERT INTO folders (id, user_id, name) VALUES (gen_random_uuid(), $1, 'y')`, [
          other,
        ])
      )
    ).rejects.toThrow(/row-level security/);
  });
});
