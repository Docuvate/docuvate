// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { BUILTIN_LABEL_SETS } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { assertTagNameNotNearDuplicate, findNearDuplicateTag } from './tag-name-uniqueness.js';

describe('tag-name-uniqueness', () => {
  const tags = [
    { id: '1', name: 'Vertrag' },
    { id: '2', name: 'Rechnung' },
  ];

  it('finds case-insensitive duplicates', () => {
    expect(findNearDuplicateTag('vertrag', tags)?.name).toBe('Vertrag');
  });

  it('finds near-duplicate spellings', () => {
    expect(findNearDuplicateTag('Rechnungen', tags)?.name).toBe('Rechnung');
  });

  it('finds typos', () => {
    expect(findNearDuplicateTag('Rechnug', tags)?.name).toBe('Rechnung');
  });

  it('keeps compounds and opposites apart', () => {
    for (const name of ['Eingangsrechnung', 'Mietvertrag', 'Vertragsstrafe'])
      expect(findNearDuplicateTag(name, tags)).toBeNull();
    const incoming = [{ id: '1', name: 'Eingangsrechnung' }];
    expect(findNearDuplicateTag('Ausgangsrechnung', incoming)).toBeNull();
  });

  it('lets every label of the marketplace exist next to the others', () => {
    const labels = BUILTIN_LABEL_SETS.flatMap((set) => set.labels);
    const names = [...new Set(labels.map((label) => label.name))];
    const all = names.map((name) => ({ id: name, name }));
    for (const name of names) expect(findNearDuplicateTag(name, all, name)).toBeNull();
  });

  it('allows editing the same tag', () => {
    expect(findNearDuplicateTag('Vertrag', tags, '1')).toBeNull();
  });

  it('throws a translated key for an existing label', () => {
    expect(() => {
      assertTagNameNotNearDuplicate('vertrag', tags);
    }).toThrow('labels.errors.alreadyExists');
  });

  it('throws a translated key for a near-duplicate spelling', () => {
    expect(() => {
      assertTagNameNotNearDuplicate('Rechnungen', tags);
    }).toThrow('labels.errors.nearDuplicate');
  });
});
