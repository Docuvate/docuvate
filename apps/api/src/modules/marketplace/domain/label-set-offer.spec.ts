// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { offersFrom } from './label-set-offer.js';

const match = (documentId: string, setId: string, probability = 0.95) => ({
  documentId,
  setId,
  label: 'x',
  probability,
});
const three = (setId: string) => ['1', '2', '3'].map((d) => match(d, setId));

describe('label set offers', () => {
  it('needs three documents that surely fit', () => {
    expect(offersFrom(three('a').slice(1), new Set())).toEqual([]);
    expect(offersFrom([...three('a').slice(1), match('4', 'a', 0.8)], new Set())).toEqual([]);
    expect(offersFrom(three('a'), new Set()).map((o) => o.setId)).toEqual(['a']);
  });

  it('puts the set with more documents first and leaves out a declined one', () => {
    const matches = [...three('a'), ...three('b'), match('4', 'b')];
    expect(offersFrom(matches, new Set()).map((o) => o.setId)).toEqual(['b', 'a']);
    expect(offersFrom(matches, new Set(['set:b'])).map((o) => o.setId)).toEqual(['a']);
  });
});
