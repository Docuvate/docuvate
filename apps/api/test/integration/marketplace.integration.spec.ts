/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial use-case doubles */
import { BUILTIN_LABEL_SETS, BUILTIN_SCHEMA_CATALOG } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ExtractionSchemaService } from '../../src/modules/extraction-schemas/application/extraction-schema.use-cases.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { MarketplaceService } from '../../src/modules/marketplace/application/marketplace.service.js';
import { PgMarketplaceRepository } from '../../src/modules/marketplace/infrastructure/pg-marketplace.repository.js';
import type {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../src/modules/recognized-fields/application/recognized-field.use-cases.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { AutomationExtensionHooks } from '../../src/shared/infrastructure/extensions/automation-extension-hooks.js';
import { DeletionExtensionHooks } from '../../src/shared/infrastructure/extensions/deletion-extension-hooks.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

describe('marketplace (Postgres)', () => {
  const pool = getIntegrationPool();
  const schemas = new PgExtractionSchemaRepository(pool);
  const taxonomy = new PgTaxonomyRepository(pool);
  const catalog = new MarketplaceService(
    new PgMarketplaceRepository(pool),
    schemas,
    taxonomy,
    new AutomationExtensionHooks()
  );
  const noFields = { execute: () => Promise.resolve([]) } as unknown as ListRecognizedFieldsUseCase;
  const noReplace = {
    execute: () => Promise.resolve([]),
  } as unknown as ReplaceRecognizedFieldsUseCase;
  const service = new ExtractionSchemaService(
    schemas,
    noFields,
    noReplace,
    catalog,
    new DeletionExtensionHooks()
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
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM marketplace_entries WHERE submitted_by = ANY($1)`, [
      [userA, userB],
    ]);
    await deleteSyntheticUser(pool, userA);
    await deleteSyntheticUser(pool, userB);
    await closeIntegrationPool();
  });

  it('records origin and counts adoptions per workspace', async () => {
    const entry = BUILTIN_SCHEMA_CATALOG[0];
    const before = (await catalog.list()).schemas.find((e) => e.id === entry.id)?.adoptions ?? 0;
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
    const after = (await catalog.list()).schemas.find((e) => e.id === entry.id)?.adoptions ?? 0;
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
      catalog.submit(userB, userB, { kind: 'schema', schemaId: own.id, category: 'privat' })
    ).rejects.toThrow();
    const sub = await catalog.submit(userA, userA, {
      kind: 'schema',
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
    expect((await catalog.list()).schemas.some((e) => e.id === sub.id)).toBe(false);
    expect((await catalog.pending()).some((p) => p.id === sub.id)).toBe(true);

    await catalog.review(sub.id, userB, 'publish', 'danke');
    const published = (await catalog.list()).schemas.find((e) => e.id === sub.id);
    expect(published).toMatchObject({ source: 'community', version: 1 });
    await expect(catalog.review(sub.id, userB, 'reject', '')).rejects.toThrow();

    // Only the original author may publish a new version.
    await expect(
      catalog.submit(userB, userB, {
        kind: 'schema',
        schemaId: own.id,
        category: 'privat',
        replacesEntryId: sub.id,
      })
    ).rejects.toThrow();
    const next = await catalog.submit(userA, userA, {
      kind: 'schema',
      schemaId: own.id,
      category: 'privat',
      replacesEntryId: sub.id,
    });
    await catalog.review(next.id, userB, 'publish', '');
    expect((await catalog.list()).schemas.find((e) => e.id === sub.id)?.version).toBe(2);
    expect((await catalog.mine(userA)).find((s) => s.id === next.id)?.status).toBe('merged');

    const third = await catalog.submit(userA, userA, {
      kind: 'schema',
      schemaId: own.id,
      category: 'privat',
    });
    await expect(catalog.review(third.id, userB, 'reject', 'doppelt')).rejects.toThrow(
      'marketplace.errors.reasonRequired'
    );
    await catalog.review(third.id, userB, 'reject', 'Gibt es schon als „Eingangsrechnung“.');
    expect((await catalog.mine(userA)).find((s) => s.id === third.id)).toMatchObject({
      status: 'rejected',
      reviewNote: 'Gibt es schon als „Eingangsrechnung“.',
    });
  });

  it('adopts label sets without duplicating existing labels and shares labels as a set', async () => {
    const set = BUILTIN_LABEL_SETS.find((x) => x.id === 'steuer');
    if (!set) throw new Error('missing set');
    // An existing label with nearly the same name and no description.
    const own = await taxonomy.createTag(userA, 'spenden');
    const first = await catalog.adoptLabelSet(userA, set.id);
    expect(first).toEqual({ created: set.labels.length - 1, updated: 1, skipped: 0 });
    const tags = await taxonomy.listTags(userA);
    const spenden = tags.find((t) => t.id === own.id);
    expect(spenden?.name).toBe('spenden');
    expect(spenden?.description).toContain('Zuwendungsbestätigungen');
    const werbung = tags.find((t) => t.name === 'Werbungskosten');
    expect(werbung?.catalog).toEqual({ id: 'steuer', version: 1 });
    expect(werbung?.color).toBe(set.labels[0]?.color);
    expect(
      (await catalog.list()).labelSets.find((x) => x.id === 'steuer')?.adoptions
    ).toBeGreaterThan(0);

    const again = await catalog.adoptLabelSet(userA, set.id);
    expect(again).toEqual({ created: 0, updated: 0, skipped: set.labels.length });
    await expect(catalog.adoptLabelSet(userA, 'nope')).rejects.toThrow();

    const sub = await catalog.submit(userA, userA, {
      kind: 'labels',
      name: 'Meine Steuer',
      category: 'privat',
      labelIds: [werbung?.id ?? '', own.id],
    });
    expect(sub.labels.map((l) => l.name).sort()).toEqual(['Werbungskosten', 'spenden']);
    await catalog.review(sub.id, userB, 'publish', '');
    const shared = (await catalog.list()).labelSets.find((x) => x.id === sub.id);
    expect(shared).toMatchObject({ source: 'community', version: 1 });
    const forB = await catalog.adoptLabelSet(userB, sub.id, ['Werbungskosten']);
    expect(forB.created).toBe(1);
    await expect(
      catalog.submit(userA, userA, {
        kind: 'labels',
        name: 'Leer',
        category: 'privat',
        labelIds: [],
      })
    ).rejects.toThrow();
  });

  it('shows visitors published entries and automations, but no adoption counts', async () => {
    const list = await catalog.listPublic();
    expect(list.schemas.map((e) => e.id)).toEqual(
      expect.arrayContaining(BUILTIN_SCHEMA_CATALOG.map((e) => e.id))
    );
    expect(list.automations.length).toBeGreaterThan(0);
    const text = JSON.stringify(list);
    expect(text).not.toContain('adoptions');
    expect(text).not.toContain(userA);
  });
});
