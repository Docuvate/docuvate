/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial use-case doubles */
import { randomUUID } from 'node:crypto';

import type { ExtractionSchemaDefinition } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DataViewService } from '../../src/modules/extraction-schemas/application/data-view.service.js';
import { ExtractionSchemaService } from '../../src/modules/extraction-schemas/application/extraction-schema.use-cases.js';
import { PgDataViewRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-data-view.repository.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { MarketplaceService } from '../../src/modules/marketplace/application/marketplace.service.js';
import { PgMarketplaceRepository } from '../../src/modules/marketplace/infrastructure/pg-marketplace.repository.js';
import type {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../src/modules/recognized-fields/application/recognized-field.use-cases.js';
import { PgRecognizedFieldRepository } from '../../src/modules/recognized-fields/infrastructure/pg-recognized-field.repository.js';
import { PgSchemaFieldContextReader } from '../../src/modules/recognized-fields/infrastructure/pg-schema-field-context.reader.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { withTenantPgClient } from '../../src/shared/infrastructure/database/tenant-pg.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

function field(key: string, label: string): ExtractionSchemaDefinition['fields'][number] {
  return {
    key,
    label,
    fieldType: 'text',
    required: true,
    description: '',
    positiveExamples: [],
    negativeExamples: [],
    showInFilter: false,
  };
}

describe('extraction schemas (Postgres)', () => {
  const pool = getIntegrationPool();
  const repository = new PgExtractionSchemaRepository(pool);
  const recognized = new PgRecognizedFieldRepository(pool);
  // Only the catalog write is under test; re-extraction scheduling is covered elsewhere.
  const listFields = { execute: (userId: string) => recognized.listForUser(userId) };
  const replaceFields = {
    execute: (userId: string, body: Parameters<ReplaceRecognizedFieldsUseCase['execute']>[1]) =>
      recognized.replaceForUser(
        userId,
        body.fields.map((f, index) => ({
          key: f.key,
          label: f.label,
          fieldType: f.fieldType ?? 'text',
          sortOrder: f.sortOrder ?? index,
          extractForAllDocuments: f.extractForAllDocuments ?? false,
          showInFilter: f.showInFilter ?? false,
          gateLabelIds: f.gateLabelIds ?? [],
          gateLabelMatch: f.gateLabelMatch === 'any' ? 'any' : 'all',
          minLabelConfidence: f.minLabelConfidence ?? null,
          confidenceGateEnabled: f.confidenceGateEnabled ?? null,
        }))
      ),
  };
  const service = new ExtractionSchemaService(
    repository,
    listFields as unknown as ListRecognizedFieldsUseCase,
    replaceFields as unknown as ReplaceRecognizedFieldsUseCase,
    new MarketplaceService(
      new PgMarketplaceRepository(pool),
      repository,
      new PgTaxonomyRepository(pool)
    )
  );
  let userA: string;
  let userB: string;

  beforeAll(async () => {
    userA = newIsolationUserId();
    userB = newIsolationUserId();
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, { id: userA, name: 'A', email: `${userA}@example.test` });
      await insertSyntheticUser(client, { id: userB, name: 'B', email: `${userB}@example.test` });
    } finally {
      client.release();
    }
    await recognized.replaceForUser(userA, [
      {
        key: 'absender',
        label: 'Absender',
        fieldType: 'text',
        sortOrder: 0,
        extractForAllDocuments: true,
        showInFilter: true,
        gateLabelIds: [],
        gateLabelMatch: 'all',
        minLabelConfidence: null,
        confidenceGateEnabled: null,
      },
    ]);
  }, 60_000);

  afterAll(async () => {
    await deleteSyntheticUser(pool, userA);
    await deleteSyntheticUser(pool, userB);
    await closeIntegrationPool();
  });

  it('publishes versions, syncs recognized fields, rolls back and isolates tenants', async () => {
    const created = await service.create(userA, {
      name: 'Eingangsrechnung',
      draft: { fields: [field('Rechnungsnummer', 'Rechnungsnummer')], labelIds: [] },
    });
    expect(created.activeVersion).toBeNull();
    expect(created.hasUnpublishedChanges).toBe(true);
    expect(created.draft.fields[0]?.key).toBe('rechnungsnummer');

    const v1 = await service.publish(userA, created.id, 'Erste Version');
    expect(v1.activeVersion).toBe(1);
    expect(v1.hasUnpublishedChanges).toBe(false);
    expect((await recognized.listForUser(userA)).map((f) => f.key)).toEqual([
      'absender',
      'rechnungsnummer',
    ]);

    await service.update(userA, created.id, {
      draft: {
        fields: [
          field('rechnungsnummer', 'Rechnungsnummer'),
          field('gesamtbetrag', 'Gesamtbetrag'),
        ],
        labelIds: [],
      },
    });
    const v2 = await service.publish(userA, created.id, undefined);
    expect(v2.activeVersion).toBe(2);
    expect(v2.versions.map((v) => v.version)).toEqual([2, 1]);
    expect((await recognized.listForUser(userA)).map((f) => f.key).sort()).toEqual([
      'absender',
      'gesamtbetrag',
      'rechnungsnummer',
    ]);

    const rolledBack = await service.activate(userA, created.id, 1);
    expect(rolledBack.activeVersion).toBe(1);
    expect(rolledBack.hasUnpublishedChanges).toBe(true);
    expect((await recognized.listForUser(userA)).map((f) => f.key).sort()).toEqual([
      'absender',
      'rechnungsnummer',
    ]);

    await expect(service.create(userA, { name: ' eingangsrechnung ' })).rejects.toThrow();

    const other = await service.create(userA, {
      name: 'Gutschrift',
      draft: { fields: [field('rechnungsnummer', 'Nummer')], labelIds: [] },
    });
    await expect(service.publish(userA, other.id, undefined)).rejects.toThrow(/anderen aktiven/);

    expect(await service.list(userB)).toEqual([]);
    const leaked = await withTenantPgClient(pool, userB, async (client) => {
      const result = await client.query<{ schema_id: string }>(
        'SELECT schema_id FROM extraction_schema_versions'
      );
      return result.rows;
    });
    expect(leaked).toEqual([]);

    await service.delete(userA, created.id);
    expect((await recognized.listForUser(userA)).map((f) => f.key)).toEqual(['absender']);
  });

  it('publishes immutable data revisions and shows current vs published', async () => {
    const dataViews = new DataViewService(repository, new PgDataViewRepository(pool));
    const docId = randomUUID();
    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
         VALUES ($1, $2, 're.pdf', 'Rechnung 1', 'application/pdf', $3, 'ready')`,
        [docId, userA, `storage/${docId}`]
      );
      await client.query(
        `INSERT INTO document_field_values (document_id, field_storage_key, value_text, confidence)
         VALUES ($1, 'global:total', '1.570,80 €', 0.9)`,
        [docId]
      );
    } finally {
      client.release();
    }
    const schema = await service.create(userA, {
      name: 'Daten',
      draft: { fields: [{ ...field('total', 'Gesamt'), fieldType: 'currency' }], labelIds: [] },
    });
    await expect(dataViews.view(userA, schema.id, 'current')).rejects.toThrow();
    await service.publish(userA, schema.id, undefined);

    const current = await dataViews.view(userA, schema.id, 'current');
    const row = current.rows.find((r) => r.documentId === docId);
    expect(row?.values.total.text).toBe('1.570,80 €');
    expect(row?.publishedRevision).toBeNull();

    const first = await dataViews.publish(userA, schema.id, [docId]);
    expect(first.published).toEqual([{ documentId: docId, revision: 1 }]);
    const again = await dataViews.publish(userA, schema.id, [docId]);
    expect(again.unchanged).toEqual([docId]);

    await withTenantPgClient(pool, userA, (c) =>
      c.query(
        `UPDATE document_field_values SET value_text = '1.309,00 €', user_confirmed = true
          WHERE document_id = $1`,
        [docId]
      )
    );
    const changed = await dataViews.view(userA, schema.id, 'current');
    expect(changed.rows.find((r) => r.documentId === docId)?.changedSincePublished).toBe(true);
    const published = await dataViews.view(userA, schema.id, 'published');
    expect(published.rows.map((r) => r.values.total.text)).toEqual(['1.570,80 €']);

    await dataViews.publish(userA, schema.id, [docId]);
    const revisions = await dataViews.revisions(userA, schema.id, docId);
    expect(revisions.map((r) => [r.revision, r.values.total.text])).toEqual([
      [2, '1.309,00 €'],
      [1, '1.570,80 €'],
    ]);

    await expect(
      withTenantPgClient(pool, userA, (c) =>
        c.query(`UPDATE document_data_revision_values SET value_text = 'x'`)
      )
    ).rejects.toThrow(/immutable/);
    await expect(dataViews.publish(userB, schema.id, [docId])).rejects.toThrow();
  });

  it('measures field quality on confirmations and corrections only', async () => {
    const dataViews = new DataViewService(repository, new PgDataViewRepository(pool));
    const docs = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const client = await pool.connect();
    try {
      for (const id of docs) {
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
           VALUES ($1, $2, 'q.pdf', 'Q', 'application/pdf', $3, 'ready')`,
          [id, userA, `storage/${id}`]
        );
      }
      // Three documents have a number; one of them was confirmed, one corrected; the fourth
      // number was missing and added by a person.
      for (const id of docs.slice(0, 3)) {
        await client.query(
          `INSERT INTO document_field_values (document_id, field_storage_key, value_text)
           VALUES ($1, 'global:qnum', 'R-1')`,
          [id]
        );
      }
      const nameId = async (user: string) =>
        (
          await client.query<{ id: string }>(
            `INSERT INTO extraction_field_names (user_id, name) VALUES ($1, 'qnum')
             ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
            [user]
          )
        ).rows[0]?.id;
      const a = await nameId(userA);
      await client.query(
        `INSERT INTO extraction_field_confirmations (user_id, document_id, field_key, field_name_id)
         VALUES ($1, $2, 'global:qnum', $3)`,
        [userA, docs[0], a]
      );
      await client.query(
        `INSERT INTO extraction_field_corrections
           (user_id, document_id, field_key, old_value, new_value, field_name_id)
         VALUES ($1, $2, 'global:qnum', 'R-9', 'R-1', $4), ($1, $3, 'global:qnum', '', 'R-4', $4)`,
        [userA, docs[1], docs[3], a]
      );
      // Another tenant's decisions never count.
      await client.query(
        `INSERT INTO extraction_field_confirmations (user_id, document_id, field_key, field_name_id)
         VALUES ($1, $2, 'global:qnum', $3)`,
        [userB, docs[2], await nameId(userB)]
      );
    } finally {
      client.release();
    }
    const schema = await service.create(userA, {
      name: 'Qualität',
      draft: { fields: [field('qnum', 'Nummer')], labelIds: [] },
    });
    await service.publish(userA, schema.id, undefined);
    const quality = await dataViews.quality(userA, schema.id);
    const q = quality.fields.find((f) => f.key === 'qnum');
    expect(q).toMatchObject({ confirmed: 1, corrected: 1, added: 1, accuracy: 0.5 });
    expect(q?.withValue).toBeGreaterThanOrEqual(3);
    expect(quality.documents).toBeGreaterThanOrEqual(4);
  });

  it('reads schema meanings and confirmed values with their layout for the ranker', async () => {
    const reader = new PgSchemaFieldContextReader(pool);
    const schema = await service.create(userA, {
      name: 'Kontext',
      draft: {
        fields: [
          {
            ...field('ctx_number', 'Belegnummer'),
            description: 'Nummer des Belegs',
            positiveExamples: ['B-1'],
            negativeExamples: ['K-9'],
          },
        ],
        labelIds: [],
      },
    });
    await service.publish(userA, schema.id, undefined);
    const confirmedDoc = randomUUID();
    const currentDoc = randomUUID();
    const client = await pool.connect();
    try {
      for (const id of [confirmedDoc, currentDoc]) {
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
           VALUES ($1, $2, 'b.pdf', 'Beleg', 'application/pdf', $3, 'ready')`,
          [id, userA, `storage/${id}`]
        );
      }
      await client.query(
        `INSERT INTO document_field_values (document_id, field_storage_key, value_text, user_confirmed)
         VALUES ($1, 'global:ctx_number', 'B-77', true), ($2, 'global:ctx_number', 'B-78', true)`,
        [confirmedDoc, currentDoc]
      );
      await client.query(
        `INSERT INTO document_extraction_blocks (document_id, position, page, x, y, width, height, text)
         VALUES ($1, 0, 1, 0.1, 0.1, 0.2, 0.02, 'Belegnummer'), ($1, 1, 1, 0.4, 0.1, 0.1, 0.02, 'B-77')`,
        [confirmedDoc]
      );
    } finally {
      client.release();
    }
    const meanings = await reader.meanings(userA, ['ctx_number', 'unknown']);
    expect(meanings.get('ctx_number')).toEqual({
      description: 'Nummer des Belegs',
      positiveExamples: ['B-1'],
      negativeExamples: ['K-9'],
    });
    const confirmed = await reader.confirmedValues(userA, ['ctx_number'], currentDoc);
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]?.fieldKey).toBe('ctx_number');
    expect(confirmed[0]?.value).toBe('B-77');
    expect(confirmed[0]?.blocks.map((b) => b.text)).toEqual(['Belegnummer', 'B-77']);
    expect(await reader.confirmedValues(userB, ['ctx_number'], currentDoc)).toEqual([]);
  });
});
