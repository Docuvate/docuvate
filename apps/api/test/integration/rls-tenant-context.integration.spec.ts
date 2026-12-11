// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { WorkerExtractCapacityCoordinator } from '../../src/modules/extraction/infrastructure/worker-extract-capacity.coordinator.js';
import { PgLabelEmbeddingRepository } from '../../src/modules/labels/infrastructure/pg-label-embedding.repository.js';
import { PgRecognizedFieldExtractionAttemptRepository } from '../../src/modules/recognized-fields/infrastructure/pg-recognized-field-extraction-attempt.repository.js';
import { EnsureDocumentRepresentationUseCase } from '../../src/modules/representation/application/ensure-document-representation.use-case.js';
import { PersistDocumentRepresentationUseCase } from '../../src/modules/representation/application/persist-document-representation.use-case.js';
import { PgDocumentRepresentationRepository } from '../../src/modules/representation/infrastructure/pg-document-representation.repository.js';
import { PgEncoderReindexRepository } from '../../src/modules/representation/infrastructure/pg-encoder-reindex.repository.js';
import { PgGlobalSearchRepository } from '../../src/modules/search/infrastructure/pg-global-search.repository.js';
import { withTenantPgClient } from '../../src/shared/infrastructure/database/tenant-pg.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

/**
 * Runs as the non-superuser, non-BYPASSRLS application role (see global-setup.ts), like
 * production. Every repository read of a FORCE ROW LEVEL SECURITY table must set
 * `app.tenant_id`; without it the rows are invisible and these assertions fail.
 */
describe('repositories set the tenant context on RLS tables', () => {
  const pool = getIntegrationPool();
  let tenantA: string;
  let tenantB: string;
  let docA: string;
  let docB: string;
  let fieldId: string;

  async function insertDocument(tenantId: string, documentId: string): Promise<void> {
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, extracted_text)
       VALUES ($1, $2, 'x.pdf', 'x', 'application/pdf', $3, 'ready',
               'Synthetic document text that is long enough for representation')`,
      [documentId, tenantId, `k/${documentId}`]
    );
  }

  async function insertRepresentation(
    tenantId: string,
    documentId: string,
    encoderId: string
  ): Promise<void> {
    await withTenantPgClient(pool, tenantId, (client) =>
      client.query(
        `INSERT INTO document_representation (
           document_id, tenant_id, encoder_id, encoder_revision, representation_version,
           document_mean_scale, document_mean_int8, document_max_scale, document_max_int8
         ) VALUES ($1, $2, $3, 'legacy-rev', 1, 0.01, $4, 0.01, $4)`,
        [documentId, tenantId, encoderId, Buffer.alloc(384, 1)]
      )
    );
  }

  beforeAll(async () => {
    tenantA = newIsolationUserId();
    tenantB = newIsolationUserId();
    const client = await pool.connect();
    try {
      for (const id of [tenantA, tenantB]) {
        await insertSyntheticUser(client, { id, name: id, email: `${id}@example.test` });
      }
    } finally {
      client.release();
    }
    docA = randomUUID();
    docB = randomUUID();
    await insertDocument(tenantA, docA);
    await insertDocument(tenantB, docB);
    await insertRepresentation(tenantA, docA, 'legacy-encoder');

    const field = await pool.query<{ id: string }>(
      `INSERT INTO recognized_field_definitions (user_id, field_key, label, field_type)
       VALUES ($1, $2, 'Synthetic', 'text')
       RETURNING id`,
      [tenantA, `synthetic_${randomUUID().slice(0, 8)}`]
    );
    fieldId = field.rows[0].id;
  });

  afterAll(async () => {
    await deleteSyntheticUser(pool, tenantA);
    await deleteSyntheticUser(pool, tenantB);
    await closeIntegrationPool();
  });

  it('extraction attempts: written and read back for the owner only', async () => {
    const repo = new PgRecognizedFieldExtractionAttemptRepository(pool);
    await repo.upsertMany(tenantA, [
      { documentId: docA, fieldDefinitionId: fieldId, outcome: 'found', confidence: 0.9 },
    ]);
    const own = await repo.listForDocument(docA, tenantA);
    expect(own.map((row) => row.fieldDefinitionId)).toEqual([fieldId]);
    expect(await repo.listForDocument(docA, tenantB)).toEqual([]);
  });

  it('global search: sees the owner representation, not the other tenant', async () => {
    const repo = new PgGlobalSearchRepository(pool);
    expect(await repo.userHasDocumentEmbeddings(tenantA)).toBe(true);
    expect(await repo.userHasDocumentEmbeddings(tenantB)).toBe(false);
  });

  it('label embeddings: a represented document is not reported as missing', async () => {
    const representationRepo = new PgDocumentRepresentationRepository(pool);
    const repo = new PgLabelEmbeddingRepository(
      pool,
      representationRepo,
      new EnsureDocumentRepresentationUseCase(
        representationRepo,
        new PersistDocumentRepresentationUseCase(representationRepo),
        new WorkerExtractCapacityCoordinator()
      )
    );
    expect(await repo.listDocumentIdsMissingEmbeddings(tenantA, 10)).not.toContain(docA);
    expect(await repo.listDocumentIdsMissingEmbeddings(tenantB, 10)).toContain(docB);
  });

  it('encoder reindex: finds the stale tenant across tenants without bypassing RLS', async () => {
    const repo = new PgEncoderReindexRepository(pool);
    const tenants = await repo.listTenantIdsWithStaleRepresentations(1000);
    expect(tenants).toContain(tenantA);
    expect(tenants).not.toContain(tenantB);
  });

  it('the integration role cannot bypass row-level security', async () => {
    const role = await pool.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
      `SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`
    );
    expect(role.rows[0]).toEqual({ rolsuper: false, rolbypassrls: false });
  });
});
