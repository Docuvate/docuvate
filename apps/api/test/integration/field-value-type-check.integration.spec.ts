// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { FieldValueTypeCheck } from '../../src/modules/extraction-feedback/application/field-value-type-check.service.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('field value type check (integration)', () => {
  const pool = getIntegrationPool();
  const userId = newIsolationUserId();
  const check = new FieldValueTypeCheck(pool);
  const end = (value: string, userConfirmed = false) => ({
    key: 'global:contract_end',
    value,
    userConfirmed,
  });

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, {
        id: userId,
        name: 'Type IT',
        email: `${userId}@example.test`,
      });
    } finally {
      client.release();
    }
    await pool.query(
      `INSERT INTO recognized_field_definitions (id, user_id, field_key, label, field_type)
       VALUES ($1, $2, 'contract_end', 'Laufzeitende', 'date')`,
      [randomUUID(), userId]
    );
  });

  afterAll(async () => {
    await deleteSyntheticUser(pool, userId);
    await closeIntegrationPool();
  });

  it('refuses text in a date field and accepts a date or an empty value', async () => {
    await expect(check.assertFits(userId, [end('Stromvertrag', true)])).rejects.toThrow(
      'documents.fieldValueTypeMismatch'
    );
    await expect(check.assertFits(userId, [end('31.12.2026', true)])).resolves.toBeUndefined();
    await expect(check.assertFits(userId, [end('', true)])).resolves.toBeUndefined();
  });

  it('an old wrong value blocks its confirmation, not the other fields', async () => {
    const other = { key: 'global:vendor', value: 'Muster GmbH' };
    const before = [end('Stromvertrag')];
    await expect(
      check.assertFits(userId, [end('Stromvertrag'), other], before)
    ).resolves.toBeUndefined();
    await expect(
      check.assertFits(userId, [end('Stromvertrag', true), other], before)
    ).rejects.toThrow('documents.fieldValueTypeMismatch');
  });
});
