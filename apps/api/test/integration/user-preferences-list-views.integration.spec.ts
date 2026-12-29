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

describe('views on labels, schemas and connectors (Postgres)', () => {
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

  it('change one by one and belong to one person', async () => {
    expect(await repo.getForUser(anna)).toMatchObject({ labelsView: null, connectorSides: null });

    await repo.setListPreferences(anna, { labelsView: 'cards' });
    await repo.setListPreferences(anna, { schemasView: 'list', connectorSides: ['sink'] });
    await repo.setListPreferences(anna, { connectorsView: 'list', connectorSides: [] });

    expect(await repo.getForUser(anna)).toMatchObject({
      labelsView: 'cards',
      schemasView: 'list',
      connectorsView: 'list',
      connectorSides: [],
    });
    expect((await repo.getForUser(ben)).labelsView).toBeNull();
  });

  it.each([
    [`labels_view = 'folders'`, /labels_view_check/],
    [`connector_sides = ARRAY['other']`, /connector_sides_check/],
  ])('refuse %s', async (change, error) => {
    await expect(
      pool.query(`UPDATE user_preferences SET ${change} WHERE user_id = $1`, [anna])
    ).rejects.toThrow(error);
  });
});
