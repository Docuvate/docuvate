// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { place } from './kinds.js';
import model from './kinds.model.json';
import { type SortSchema, suggest } from './sorting.js';

const schema = (id: string, more: Partial<SortSchema> = {}): SortSchema => ({
  id,
  name: id,
  catalogId: null,
  labelIds: ['label-' + id],
  ...more,
});
const invoices = schema('invoices', { catalogId: 'eingangsrechnung' });
const own = schema('own');
/** Unit vectors with the given closeness to [1, 0]. */
const at = (score: number) => [score, Math.sqrt(1 - score * score)];
const near = (schemaId: string, score: number) => ({ schemaId, place: at(score) });
const guess = (id: string, score: number) => ({ id, score, sure: score >= 0.55 });
const here = [1, 0];

describe('suggest', () => {
  it('learns an own schema from a sorted document', () => {
    expect(suggest(here, null, [near('own', 0.6), near('invoices', 0.4)], [own, invoices])).toEqual(
      { schemaId: 'own', kind: null, sure: true }
    );
  });

  it('marks a distant example as unsure and leaves out one that is too far', () => {
    expect(suggest(here, null, [near('own', 0.4)], [own])).toEqual({
      schemaId: 'own',
      kind: null,
      sure: false,
    });
    expect(suggest(here, null, [near('own', 0.2)], [own]).schemaId).toBeNull();
  });

  it('is not sure where the sorted documents contradict the model', () => {
    const examples = [near('own', 0.9)];
    const schemas = [own, invoices];
    expect(suggest(here, guess('eingangsrechnung', 0.9), examples, schemas)).toEqual({
      schemaId: 'own',
      kind: null,
      sure: false,
    });
    expect(suggest(here, guess('eingangsrechnung', 0.4), examples, schemas).sure).toBe(true);
  });

  it('uses the model for adopted schemas and for own ones of the same name', () => {
    expect(suggest(here, guess('eingangsrechnung', 0.8), [], [invoices])).toEqual({
      schemaId: 'invoices',
      kind: null,
      sure: true,
    });
    expect(suggest(here, guess('eingangsrechnung', 0.4), [], [invoices]).sure).toBe(false);
    const named = schema('mine', { name: 'mietvertrag ' });
    expect(suggest(here, guess('mietvertrag', 0.8), [], [named]).schemaId).toBe('mine');
  });

  it('never is sure about a kind that needs a new schema', () => {
    expect(suggest(here, guess('mietvertrag', 0.9), [], [invoices])).toEqual({
      schemaId: null,
      kind: { id: 'mietvertrag', name: 'Mietvertrag' },
      sure: false,
    });
  });

  it('proposes no new schema on a mere guess', () => {
    expect(suggest(here, guess('mietvertrag', 0.4), [], [invoices]).kind).toBeNull();
    expect(suggest(here, guess('eingangsrechnung', 0.4), [], [invoices]).schemaId).toBe('invoices');
  });

  it('suggests no schema that is only a draft', () => {
    const draft = schema('invoices', { catalogId: 'eingangsrechnung', labelIds: [] });
    expect(suggest(here, guess('eingangsrechnung', 0.9), [], [draft])).toEqual({
      schemaId: null,
      kind: null,
      sure: false,
    });
  });
});

describe('place', () => {
  it('puts a page next to itself and away from another kind', () => {
    const [page, letter] = model.samples.map(({ vector }) => {
      const bytes = Buffer.from(vector, 'base64');
      return place(Array.from({ length: bytes.length / 4 }, (_, i) => bytes.readFloatLE(i * 4)));
    });
    const close = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * (b[i] ?? 0), 0);
    if (!page || !letter) throw new Error('samples are missing');
    expect(close(page, page)).toBeCloseTo(1);
    expect(close(page, letter)).toBeLessThan(0.3);
    expect(place([1, 2])).toBeNull();
  });
});
