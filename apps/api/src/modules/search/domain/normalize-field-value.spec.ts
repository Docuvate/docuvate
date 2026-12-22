// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import {
  digitsOnlyForSearch,
  normalizeFieldValue,
  parseDateValue,
  parseQueryScalarProbe,
  valueFitsFieldType,
} from './normalize-field-value.js';

describe('normalizeFieldValue', () => {
  it('normalizes currency amounts', () => {
    expect(normalizeFieldValue('12,50 €', 'currency').numeric).toBe(12.5);
    expect(normalizeFieldValue('EUR 12.50', 'currency').numeric).toBe(12.5);
    expect(normalizeFieldValue('1.234,56', 'currency').numeric).toBe(1234.56);
  });

  it.each([
    ['1644,76 EUR', 1644.76],
    ['1 644,76 €', 1644.76],
    ["CHF 1'644.76", 1644.76],
    ['1.644 EUR', 1644],
    ['1.234.567', 1234567],
    ['0.125', 0.125],
    ['12.50', 12.5],
  ])('reads grouped thousands: %s', (text, amount) => {
    expect(normalizeFieldValue(text, 'currency').numeric).toBe(amount);
  });

  it('normalizes dates without fuzzy numeric matching', () => {
    expect(normalizeFieldValue('15.03.2024', 'date').dateIso).toBe('2024-03-15');
    expect(normalizeFieldValue('2024-03-15', 'date').dateIso).toBe('2024-03-15');
    expect(normalizeFieldValue('15. März 2024', 'date').dateIso).toBe('2024-03-15');
  });

  it('folds text for trigram search', () => {
    expect(normalizeFieldValue('Nordwind GmbH', 'text').textNorm).toBe('nordwind gmbh');
  });
});

describe('parseDateValue', () => {
  it.each([
    ['19.12.2026', '2026-12-19'],
    ['19.12.26', '2026-12-19'],
    ['1. 2. 2027', '2027-02-01'],
    ['04.04.2023 14:58:00', '2023-04-04'],
    ['zum 31.12.2026 (Zugang beim Anbieter)', '2026-12-31'],
    ['31. Dez. 2026', '2026-12-31'],
    ['Köln, den 1. März 2027', '2027-03-01'],
    ['31/12/2026', '2026-12-31'],
    ['December 31, 2026', '2026-12-31'],
    ['2026-12-31T00:00:00Z', '2026-12-31'],
  ])('reads %s', (text, iso) => {
    expect(parseDateValue(text)).toBe(iso);
  });

  it.each(['31.02.2026', '01.01.2026 - 31.12.2026', '3 Monate zum Vertragsende', '12.2026', ''])(
    'does not guess: %s',
    (text) => {
      expect(parseDateValue(text)).toBeNull();
    }
  );
});

describe('valueFitsFieldType', () => {
  it.each([
    ['Stromvertrag', 'date', false],
    ['31.02.2026', 'date', false],
    ['31.12.2026', 'date', true],
    ['', 'date', true],
    ['unbekannt', 'currency', false],
    ['119,00', 'currency', true],
    ['Stromvertrag', 'text', true],
  ] as const)('%s as %s: %s', (value, type, fits) => {
    expect(valueFitsFieldType(value, type)).toBe(fits);
  });
});

describe('parseQueryScalarProbe', () => {
  it('treats a query as a date only when it is nothing else', () => {
    expect(parseQueryScalarProbe('15. März 2024').dateIso).toBe('2024-03-15');
    expect(parseQueryScalarProbe('Rechnung 15.03.2024').dateIso).toBeNull();
  });

  it('detects query amount and date probes', () => {
    expect(parseQueryScalarProbe('12,50').numeric).toBe(12.5);
    expect(parseQueryScalarProbe('15.03.2024').dateIso).toBe('2024-03-15');
  });

  it('exposes digit probe so 1234 can match 1.234,56', () => {
    expect(digitsOnlyForSearch('1.234,56')).toBe('123456');
    expect(parseQueryScalarProbe('1234').digits).toBe('1234');
    expect(parseQueryScalarProbe('1.234,56').digits).toBe('123456');
  });
});
