// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterAll, describe, expect, it } from 'vitest';

import {
  type DatabaseSession,
  databaseSessionCacheKey,
  runWithDatabaseSession,
  SessionPool,
} from '../../src/shared/infrastructure/database/request-database-session.js';

const anna: DatabaseSession = {
  role: 'docuvate_rls_enforcer',
  settings: { 'app.person_id': 'anna' },
};
const WHO = `SELECT current_user::text AS role, COALESCE(current_setting('app.person_id', true), '') AS person`;

describe('connections act as the person of the request', () => {
  // One connection: whatever a request leaves behind would reach the next one.
  const pool = new SessionPool({ connectionString: process.env.DATABASE_URL, max: 1 });
  const who = async () => (await pool.query<{ role: string; person: string }>(WHO)).rows[0];

  afterAll(() => pool.end());

  it('sets role and settings and takes them back', async () => {
    const before = await who();
    expect(before.person).toBe('');
    expect(await runWithDatabaseSession(anna, who)).toEqual({
      role: 'docuvate_rls_enforcer',
      person: 'anna',
    });
    expect(await who()).toEqual(before);
  });

  it('leaves nothing behind after an error inside a transaction', async () => {
    const before = await who();
    await expect(
      runWithDatabaseSession(anna, async () => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query('SELECT 1 / 0');
        } finally {
          client.release();
        }
      })
    ).rejects.toThrow(/division by zero/);
    expect(await who()).toEqual(before);
  });

  it('a role that does not exist fails instead of running without limits', async () => {
    const broken = { ...anna, role: 'no_such_role' };
    await expect(runWithDatabaseSession(broken, who)).rejects.toThrow(/no_such_role/);
    expect((await who()).person).toBe('');
  });

  it('background work inside a request can step out of the session', async () => {
    const outside = await who();
    expect(await runWithDatabaseSession(anna, () => runWithDatabaseSession(null, who))).toEqual(
      outside
    );
  });

  it('caches keep people apart', () => {
    const key = () => databaseSessionCacheKey('owner');
    const ben = { ...anna, settings: { 'app.person_id': 'ben' } };
    expect(
      new Set([key(), runWithDatabaseSession(anna, key), runWithDatabaseSession(ben, key)]).size
    ).toBe(3);
  });
});
