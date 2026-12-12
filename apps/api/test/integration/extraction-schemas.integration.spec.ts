/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial use-case doubles */
import type { ExtractionSchemaDefinition } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ExtractionSchemaService } from '../../src/modules/extraction-schemas/application/extraction-schema.use-cases.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import type {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../src/modules/recognized-fields/application/recognized-field.use-cases.js';
import { PgRecognizedFieldRepository } from '../../src/modules/recognized-fields/infrastructure/pg-recognized-field.repository.js';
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
    replaceFields as unknown as ReplaceRecognizedFieldsUseCase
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
});
