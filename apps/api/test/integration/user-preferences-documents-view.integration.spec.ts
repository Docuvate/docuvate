// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PgUserPreferencesRepository } from '../../src/modules/settings/infrastructure/pg-user-preferences.repository.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('last view on the documents (Postgres)', () => {
  const pool = getIntegrationPool();
  const repo = new PgUserPreferencesRepository(pool);
  const [anna, ben] = [newIsolationUserId(), newIsolationUserId()];

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      for (const id of [anna, ben]) {
        await insertSyntheticUser(client, { id, name: 'V', email: `${id}@example.test` });
      }
    } finally {
      client.release();
    }
  }, 60_000);

  afterAll(async () => {
    await deleteSyntheticUser(pool, anna);
    await deleteSyntheticUser(pool, ben);
    await closeIntegrationPool();
  });

  it('is kept per person and survives changes to other settings', async () => {
    expect((await repo.getForUser(anna)).documentsView).toBeNull();

    await repo.setDocumentsView(anna, 'folders');
    await repo.setDocumentsView(anna, 'deadlines');
    await repo.setDocumentsView(ben, 'data');
    const saved = await repo.upsert(anna, { themePreference: 'dark' });

    expect(saved).toMatchObject({ documentsView: 'deadlines', themePreference: 'dark' });
    expect((await repo.getForUser(ben)).documentsView).toBe('data');
  });

  it('refuses a view that does not exist', async () => {
    await expect(
      pool.query(`UPDATE user_preferences SET documents_view = 'grid' WHERE user_id = $1`, [anna])
    ).rejects.toThrow(/documents_view_check/);
  });
});
