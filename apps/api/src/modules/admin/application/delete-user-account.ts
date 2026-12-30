// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { Pool, PoolClient } from 'pg';

import type { ObjectStorage } from '../../../shared/domain/ports.js';

/**
 * Tables that hold a person's data without a cascading reference to the user, and the two whose
 * restricting references would stop the cascade.
 */
const EXPLICIT_TABLES = [
  'extraction_field_corrections',
  'extraction_field_confirmations',
  'automations',
  'agents',
  'personal_access_tokens',
  'ml_field_suggestions',
  'document_ml_runs',
  'job_outbox',
] as const;

/** The same, where the owner column is called `tenant_id`. */
const TENANT_TABLES = ['label_catalog_adoptions', 'schema_catalog_adoptions'] as const;

/**
 * Removes a user with everything they own: documents, structure, settings, sign-ins and stored
 * files. There is no way back. Returns false when the user does not exist. The caller decides who
 * may do this and whom it may hit.
 *
 * The rows go in one transaction; files follow after the commit, so a storage failure never leaves
 * documents without their files. Leftover files are only logged.
 * `before` runs first in that transaction; when it throws, nothing is deleted.
 */
export async function deleteUserAccount(
  pool: Pool,
  storage: Pick<ObjectStorage, 'deleteObject'>,
  userId: string,
  before?: (client: PoolClient) => Promise<void>
): Promise<boolean> {
  const client = await pool.connect();
  let keys: string[] = [];
  try {
    await client.query('BEGIN');
    const found = await client.query(`SELECT 1 FROM "user" WHERE id = $1 FOR UPDATE`, [userId]);
    if (!found.rows[0]) {
      await client.query('ROLLBACK');
      return false;
    }
    await before?.(client);
    const stored = await client.query<{ key: string }>(
      `SELECT DISTINCT k.key
       FROM documents d
       CROSS JOIN LATERAL (
         VALUES (d.storage_key), (d.preview_storage_key), (d.archived_storage_key)
         UNION ALL
         SELECT i.thumbnail_storage_key FROM document_extraction_images i WHERE i.document_id = d.id
       ) AS k(key)
       WHERE d.user_id = $1 AND trim(k.key) <> ''`,
      [userId]
    );
    keys = stored.rows.map((row) => row.key);
    for (const table of EXPLICIT_TABLES) {
      await client.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
    }
    for (const table of TENANT_TABLES) {
      await client.query(`DELETE FROM ${table} WHERE tenant_id = $1`, [userId]);
    }
    await client.query(`DELETE FROM "user" WHERE id = $1`, [userId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  for (let i = 0; i < keys.length; i += 20) {
    const batch = keys.slice(i, i + 20);
    const results = await Promise.allSettled(batch.map((key) => storage.deleteObject(key)));
    results.forEach((result, n) => {
      if (result.status === 'rejected') {
        console.warn('document file not removed from storage', batch[n], result.reason);
      }
    });
  }
  return true;
}
