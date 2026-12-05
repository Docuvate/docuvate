// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { splitRecognizedFieldsAndSuggestions } from './recognizedFieldDisplay';

describe('splitRecognizedFieldsAndSuggestions', () => {
  it('surfaces plain vendor as suggestion without catalog entry', () => {
    const { recognizedFields, heuristicSuggestions } = splitRecognizedFieldsAndSuggestions(
      [{ key: 'vendor', value: 'Acme GmbH' }],
      new Set()
    );
    expect(recognizedFields).toEqual([]);
    expect(heuristicSuggestions[0]?.key).toBe('vendor');
  });

  it('collapses shared Betrag aliases to one recognized row', () => {
    const { recognizedFields } = splitRecognizedFieldsAndSuggestions(
      [
        { key: 'amount', value: '83.29', confidence: 0.9, userConfirmed: true },
        { key: 'global:betrag', value: '83,29 €', confidence: 0.8, userConfirmed: true },
        { key: 'global:datum', value: '11.09.2026', confidence: 0.9 },
      ],
      new Set(['amount', 'betrag', 'datum'])
    );
    expect(recognizedFields.filter((f) => /betrag|amount/i.test(f.key))).toHaveLength(1);
    expect(recognizedFields.find((f) => f.key === 'global:betrag')?.value).toBe('83,29 €');
  });
});
