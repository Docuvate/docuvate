// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { BUILTIN_LABEL_SETS } from '@docuvate/contracts';
import pg from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { AutomationExtensionHooks } from '../../../shared/infrastructure/extensions/automation-extension-hooks.js';
import { createTaxonomyRepositoryStub } from '../../../test-support/taxonomy-repository.stub.js';
import { PgExtractionSchemaRepository } from '../../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import type { TagEntity } from '../../taxonomy/domain/taxonomy.entity.js';
import { PgMarketplaceRepository } from '../infrastructure/pg-marketplace.repository.js';
import { MarketplaceService } from './marketplace.service.js';

const tagNamed = (name: string, description: string): TagEntity => ({
  id: name,
  userId: 'u',
  name,
  description,
  catalog: null,
  isInbox: false,
  matchingAlgorithm: 'none',
  match: '',
});

function workspace(...own: string[]) {
  const tags = own.map((name) => tagNamed(name, 'Eigene'));
  // Never connects: the one query of an adoption is replaced below.
  const pool = new pg.Pool();
  const market = new PgMarketplaceRepository(pool);
  vi.spyOn(market, 'recordLabelAdoption').mockResolvedValue(undefined);
  const taxonomy = createTaxonomyRepositoryStub({
    listTags: () => Promise.resolve([...tags]),
    createTag: (_user, name) => {
      const tag = tagNamed(name, '');
      tags.push(tag);
      return Promise.resolve(tag);
    },
  });
  const service = new MarketplaceService(
    market,
    new PgExtractionSchemaRepository(pool),
    taxonomy,
    new AutomationExtensionHooks()
  );
  return { service, names: () => tags.map((tag) => tag.name) };
}
const labelsOf = (id: string) =>
  BUILTIN_LABEL_SETS.find((set) => set.id === id)?.labels.map((label) => label.name) ?? [];

describe('adopting a label set', () => {
  it('creates every label of the set, also similar ones', async () => {
    const { service, names } = workspace();
    const result = await service.adoptLabelSet('u', 'buchhaltung');
    expect(result.created).toBe(labelsOf('buchhaltung').length);
    expect(names()).toEqual(expect.arrayContaining(['Eingangsrechnung', 'Ausgangsrechnung']));
  });

  it('creates them next to the labels of another set', async () => {
    const { service, names } = workspace();
    await service.adoptLabelSet('u', 'haushalt');
    await service.adoptLabelSet('u', 'buchhaltung');
    expect(names()).toEqual([...labelsOf('haushalt'), ...labelsOf('buchhaltung')]);
  });

  it('keeps an existing label with the same name in another spelling', async () => {
    const { service, names } = workspace('Rechnungen');
    await service.adoptLabelSet('u', 'haushalt', ['Rechnung']);
    expect(names()).toEqual(['Rechnungen']);
  });
});
