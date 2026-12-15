// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DataViewDto, DataViewRowDto } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { currencyOf, currencyTotals, dataViewCsv } from './dataViewFormat';

const cell = (text: string, numeric: number | null) => ({
  text,
  numeric,
  date: null,
  confidence: 0.9,
  confirmed: false,
});

const row = (id: string, total?: ReturnType<typeof cell>): DataViewRowDto => ({
  documentId: id,
  title: `Doc; ${id}`,
  values: total ? { total } : {},
  publishedRevision: null,
  changedSincePublished: false,
});

describe('data view format', () => {
  it('detects currencies and never adds different ones', () => {
    expect(currencyOf('1.570,80 €')).toBe('EUR');
    expect(currencyOf('CHF 1904.00')).toBe('CHF');
    expect(currencyOf('1904')).toBeNull();
    const result = currencyTotals(
      [
        row('a', cell('100,00 €', 100)),
        row('b', cell('50 EUR', 50)),
        row('c', cell('CHF 10', 10)),
        row('d', cell('12', 12)),
        row('e'),
      ],
      'total'
    );
    expect([...result.totals]).toEqual([
      ['EUR', 150],
      ['CHF', 10],
    ]);
    expect(result.uncounted).toBe(1);
  });

  it('uses the document currency field for amounts printed without a symbol', () => {
    const withCurrency = (id: string, amount: number, code: string): DataViewRowDto => ({
      ...row(id, cell(String(amount), amount)),
      values: { total: cell(String(amount), amount), currency: cell(code, null) },
    });
    const result = currencyTotals(
      [withCurrency('a', 100, 'EUR'), withCurrency('b', 20, 'chf'), row('c', cell('5', 5))],
      'total'
    );
    expect([...result.totals]).toEqual([
      ['EUR', 100],
      ['CHF', 20],
    ]);
    expect(result.uncounted).toBe(1);
  });

  it('writes semicolon CSV with quoting and the source document', () => {
    const view: DataViewDto = {
      schemaId: 's',
      schemaName: 'S',
      schemaVersion: 1,
      layer: 'current',
      columns: [{ key: 'total', label: 'Gesamt', fieldType: 'currency', required: true }],
      rows: [],
      truncated: false,
    };
    const csv = dataViewCsv(view, [row('a', cell('1;2 €', 1.2)), row('b')]);
    expect(csv.split('\r\n')).toEqual([
      '﻿document_id;document;Gesamt;revision',
      'a;"Doc; a";"1;2 €";',
      'b;"Doc; b";;',
      '',
    ]);
  });
});
