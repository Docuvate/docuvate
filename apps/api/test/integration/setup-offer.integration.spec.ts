// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildSyntheticUser } from '../../../../packages/testing/src/factories/index.js';
import { PgSetupRepository } from '../../src/modules/setup/infrastructure/pg-setup.repository.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { withTenantPgClient } from '../../src/shared/infrastructure/database/tenant-pg.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('PgSetupRepository (Testcontainers Postgres)', () => {
  const pool = getIntegrationPool();
  const repo = new PgSetupRepository(pool);
  const taxonomy = new PgTaxonomyRepository(pool);
  let userId: string;

  beforeEach(async () => {
    userId = newIsolationUserId();
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, buildSyntheticUser({ id: userId }));
    } finally {
      client.release();
    }
  });
  afterEach(() => deleteSyntheticUser(pool, userId));
  afterAll(() => closeIntegrationPool());

  /** A document that has been read and carries these labels. */
  async function document(...tagIds: string[]): Promise<string> {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
       VALUES ($1, $2, 'a.pdf', 'a', 'application/pdf', $3, 'ready')`,
      [id, userId, `k/${id}`]
    );
    for (const tagId of tagIds) await taxonomy.assignTagToDocument(id, tagId);
    await withTenantPgClient(pool, userId, (client) =>
      client.query(
        `INSERT INTO document_representation (
           document_id, tenant_id, encoder_id, encoder_revision, representation_version,
           document_mean_scale, document_mean_int8, document_max_scale, document_max_int8)
         VALUES ($1, $2, 'intfloat/multilingual-e5-small', 'test-rev', 1, 0.01, $3, 0.01, $3)`,
        [id, userId, Buffer.alloc(384, 1)]
      )
    );
    return id;
  }

  it('finds documents without a label and tells whether they are still in the inbox', async () => {
    const inbox = await taxonomy.ensureInboxTag(userId);
    const label = await taxonomy.createTag(userId, 'Rechnung', {});
    const waiting = await document(inbox.id);
    const filed = await document();
    await document(label.id);
    const found = await repo.newestWithoutLabel(userId);
    expect(new Map(found.map((d) => [d.id, d.inInbox]))).toEqual(
      new Map([
        [waiting, true],
        [filed, false],
      ])
    );
    expect(await repo.newestWithoutLabel(newIsolationUserId())).toEqual([]);
  });

  it('knows the label of the active version, not the one of the draft', async () => {
    const label = await taxonomy.createTag(userId, 'Rechnung', {});
    const other = await taxonomy.createTag(userId, 'Vertrag', {});
    await withTenantPgClient(pool, userId, async (client) => {
      const add = async (catalogId: string, active: number | null) => {
        const { rows } = await client.query<{ id: string }>(
          `INSERT INTO extraction_schemas (tenant_id, name, draft, active_version, catalog_id, catalog_version)
           VALUES ($1, $2, $3, $4, $2, 1) RETURNING id`,
          [userId, catalogId, { fields: [], labelIds: [other.id] }, active]
        );
        return rows[0]?.id;
      };
      const published = await add('eingangsrechnung', 1);
      await client.query(
        `INSERT INTO extraction_schema_versions (schema_id, tenant_id, version, definition)
         VALUES ($1, $2, 1, $3)`,
        [published, userId, { fields: [], labelIds: [label.id] }]
      );
      await add('vertrag', null);
    });
    const found = await repo.adoptedSchemas(userId);
    expect(new Map(found.map((s) => [s.id, s.label]))).toEqual(
      new Map([
        ['eingangsrechnung', 'Rechnung'],
        ['vertrag', null],
      ])
    );
    expect(await repo.adoptedSchemas(newIsolationUserId())).toEqual([]);

    const schemas = await repo.schemas(userId);
    expect(new Map(schemas.map((s) => [s.catalogId, s.labelIds]))).toEqual(
      new Map([
        ['eingangsrechnung', [label.id]],
        ['vertrag', []],
      ])
    );
  });

  it('learns only from labels a person has given', async () => {
    const label = await taxonomy.createTag(userId, 'Rechnung', {});
    const other = await taxonomy.createTag(userId, 'Privat', {});
    await document(label.id);
    const confirmed = await document();
    for (const tag of [label, other])
      await taxonomy.assignTagToDocument(confirmed, tag.id, { userConfirmed: true });
    const sorted = await repo.sorted(userId, [label.id]);
    expect(sorted).toEqual([{ labelIds: [label.id], vector: new Array(384).fill(1) }]);
    expect(await repo.sorted(newIsolationUserId(), [label.id])).toEqual([]);
  });
});
