/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial use-case doubles */
import { BUILTIN_SCHEMA_CATALOG } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ExtractionSchemaService } from '../../src/modules/extraction-schemas/application/extraction-schema.use-cases.js';
import { SchemaCatalogService } from '../../src/modules/extraction-schemas/application/schema-catalog.service.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { PgSchemaCatalogRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-schema-catalog.repository.js';
import type {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../src/modules/recognized-fields/application/recognized-field.use-cases.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('schema marketplace (Postgres)', () => {
  const pool = getIntegrationPool();
  const schemas = new PgExtractionSchemaRepository(pool);
  const catalogRepo = new PgSchemaCatalogRepository(pool);
  const catalog = new SchemaCatalogService(catalogRepo, schemas);
  const noFields = { execute: () => Promise.resolve([]) } as unknown as ListRecognizedFieldsUseCase;
  const noReplace = {
    execute: () => Promise.resolve([]),
  } as unknown as ReplaceRecognizedFieldsUseCase;
  const service = new ExtractionSchemaService(schemas, noFields, noReplace, catalog);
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
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM schema_catalog_entries WHERE submitted_by = ANY($1)`, [
      [userA, userB],
    ]);
    await deleteSyntheticUser(pool, userA);
    await deleteSyntheticUser(pool, userB);
    await closeIntegrationPool();
  });

  it('records origin and counts adoptions per workspace', async () => {
    const entry = BUILTIN_SCHEMA_CATALOG[0];
    const before = (await catalog.market()).entries.find((e) => e.id === entry.id)?.adoptions ?? 0;
    const a = await service.create(userA, {
      name: entry.name,
      icon: entry.icon,
      catalog: { id: entry.id, version: 99 },
    });
    expect(a.catalog).toEqual({ id: entry.id, version: entry.version });
    await service.create(userB, {
      name: entry.name,
      icon: entry.icon,
      catalog: { id: entry.id, version: 1 },
    });
    await service.create(userA, {
      name: `${entry.name} 2`,
      icon: entry.icon,
      catalog: { id: entry.id, version: 1 },
    });
    const after = (await catalog.market()).entries.find((e) => e.id === entry.id)?.adoptions ?? 0;
    expect(after - before).toBe(2);

    await expect(
      service.create(userA, { name: 'X', icon: 'file-text', catalog: { id: 'nope', version: 1 } })
    ).rejects.toThrow();
    const updated = await service.update(userA, a.id, { catalogVersion: 1 });
    expect(updated.catalog?.version).toBe(1);
  });

  it('runs submission, review and versioned updates', async () => {
    const own = await service.create(userA, {
      name: 'Hundesteuer',
      icon: 'receipt-euro',
      draft: {
        labelIds: [],
        fields: [
          {
            key: 'betrag',
            label: 'Betrag',
            fieldType: 'number',
            required: true,
            description: 'Jahresbetrag',
            positiveExamples: ['secret example'],
            negativeExamples: [],
            showInFilter: false,
          },
        ],
      },
    });
    await expect(
      catalog.submit(userB, userB, { schemaId: own.id, category: 'privat' })
    ).rejects.toThrow();
    const sub = await catalog.submit(userA, userA, {
      schemaId: own.id,
      category: 'privat',
      tags: ['steuer'],
    });
    expect(sub.status).toBe('pending');
    expect(sub.fields).toEqual([
      {
        key: 'betrag',
        label: 'Betrag',
        type: 'decimal',
        required: true,
        description: 'Jahresbetrag',
        examples: [],
      },
    ]);
    expect((await catalog.market()).entries.some((e) => e.id === sub.id)).toBe(false);
    expect((await catalog.pending()).some((p) => p.id === sub.id)).toBe(true);

    await catalog.review(sub.id, userB, 'publish', 'danke');
    const published = (await catalog.market()).entries.find((e) => e.id === sub.id);
    expect(published).toMatchObject({ source: 'community', version: 1 });
    await expect(catalog.review(sub.id, userB, 'reject', '')).rejects.toThrow();

    // Only the original author may publish a new version.
    await expect(
      catalog.submit(userB, userB, {
        schemaId: own.id,
        category: 'privat',
        replacesEntryId: sub.id,
      })
    ).rejects.toThrow();
    const next = await catalog.submit(userA, userA, {
      schemaId: own.id,
      category: 'privat',
      replacesEntryId: sub.id,
    });
    await catalog.review(next.id, userB, 'publish', '');
    expect((await catalog.market()).entries.find((e) => e.id === sub.id)?.version).toBe(2);
    expect((await catalog.mine(userA)).find((s) => s.id === next.id)?.status).toBe('merged');

    const third = await catalog.submit(userA, userA, { schemaId: own.id, category: 'privat' });
    await catalog.review(third.id, userB, 'reject', 'doppelt');
    expect((await catalog.mine(userA)).find((s) => s.id === third.id)).toMatchObject({
      status: 'rejected',
      reviewNote: 'doppelt',
    });
  });
});
