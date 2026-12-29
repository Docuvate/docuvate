// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField } from '@docuvate/contracts';
import {
  dedupeExtractedFields,
  isPlausibleExtractedDateValue,
  partitionRecognizedAndHeuristicSuggestions,
} from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { mergeExtractedFields } from './merge-extracted-fields.js';

describe('isPlausibleExtractedDateValue', () => {
  it('accepts common DE and ISO date strings', () => {
    expect(isPlausibleExtractedDateValue('16.06.2024')).toBe(true);
    expect(isPlausibleExtractedDateValue(' 16.06.2024 ')).toBe(true);
    expect(isPlausibleExtractedDateValue('2024-06-16')).toBe(true);
    expect(isPlausibleExtractedDateValue('16/06/2024')).toBe(true);
    expect(isPlausibleExtractedDateValue('June 16, 2024')).toBe(true);
  });

  it('rejects label bleed-through and empty values', () => {
    expect(isPlausibleExtractedDateValue('Ist-Technologie:')).toBe(false);
    expect(isPlausibleExtractedDateValue('NW-2026-0042')).toBe(false);
    expect(isPlausibleExtractedDateValue('Fällig 16.06.2024')).toBe(false);
    expect(isPlausibleExtractedDateValue('')).toBe(false);
    expect(isPlausibleExtractedDateValue('   ')).toBe(false);
  });

  it('partition drops invoice-number date suggestions', () => {
    const { suggestions } = partitionRecognizedAndHeuristicSuggestions(
      [
        { key: 'suggestion:date', value: 'NW-2026-0042', confidence: 0.9 },
        { key: 'suggestion:amount', value: '1234.56', confidence: 0.9 },
      ],
      new Set()
    );
    expect(suggestions.find((row) => row.key === 'date')).toBeUndefined();
    expect(suggestions.find((row) => row.key === 'amount')?.value).toBe('1234.56');
  });
});

describe('dedupeExtractedFields', () => {
  it('drops implausible datum rows and keeps the valid date', () => {
    const fields: ExtractedField[] = [
      { key: 'global:datum', value: 'Ist-Technologie:', confidence: 0.95 },
      { key: 'date', value: '16.06.2024', confidence: 0.4 },
    ];
    const deduped = dedupeExtractedFields(fields);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.value).toBe('16.06.2024');
  });

  it('collapses plain date and global datum to one global field', () => {
    const fields: ExtractedField[] = [
      { key: 'date', value: '16.04.2025', confidence: 0.55 },
      { key: 'global:datum', value: '16.04.2025', confidence: 0.78 },
      { key: 'vendor', value: 'Firma', confidence: 0.5 },
    ];
    const deduped = dedupeExtractedFields(fields);
    expect(deduped).toHaveLength(2);
    expect(deduped.map((f) => f.key).sort()).toEqual(['global:datum', 'vendor']);
  });

  it('prefers label-scoped field over global for the same semantic key', () => {
    const fields: ExtractedField[] = [
      { key: 'global:datum', value: '01.01.2025', confidence: 0.9 },
      {
        key: 'label:11111111-1111-4111-8111-111111111111:datum',
        value: '16.04.2025',
        confidence: 0.8,
        tagId: '11111111-1111-4111-8111-111111111111',
      },
    ];
    const deduped = dedupeExtractedFields(fields);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.key).toMatch(/^label:/);
  });
});

describe('dedupeExtractedFields keeps fields of their own', () => {
  const tag = '11111111-1111-4111-8111-111111111111';

  it('never merges two global fields that only mean something alike', () => {
    const fields: ExtractedField[] = [
      { key: 'global:invoice_number', value: 'A 1', confidence: 1 },
      { key: 'global:rechnungsnummer', value: 'A 1', confidence: 1, userConfirmed: true },
      { key: 'global:absender', value: 'Firma', confidence: 0.9 },
      { key: 'global:lieferant', value: 'Firma', confidence: 0.4 },
    ];
    expect(dedupeExtractedFields(fields)).toEqual(fields);
  });

  it('keeps a global field beside a label field of another name', () => {
    const fields: ExtractedField[] = [
      { key: 'global:rechnungsnummer', value: 'A 1' },
      { key: `label:${tag}:invoice_number`, value: 'A 1', tagId: tag },
    ];
    expect(dedupeExtractedFields(fields)).toEqual(fields);
  });

  it('keeps what a person confirmed', () => {
    const fields: ExtractedField[] = [
      { key: 'global:datum', value: '01.01.2025', userConfirmed: true },
      { key: `label:${tag}:datum`, value: '16.04.2025', tagId: tag },
      { key: 'vendor', value: 'Firma', userConfirmed: true },
      { key: 'global:vendor', value: 'Andere' },
    ];
    expect(dedupeExtractedFields(fields)).toEqual(fields);
  });
});

describe('mergeExtractedFields', () => {
  it('dedupes after merging patches', () => {
    const existing: ExtractedField[] = [{ key: 'date', value: '16.04.2025' }];
    const patches: ExtractedField[] = [
      { key: 'global:datum', value: '16.04.2025', confidence: 0.75 },
    ];
    const merged = mergeExtractedFields(existing, patches);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.key).toBe('global:datum');
  });
});
