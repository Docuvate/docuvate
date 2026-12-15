// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DataViewCellDto, DataViewDto, DataViewRowDto } from '@docuvate/contracts';

import { CURRENCY_FIELD_KEY } from '../schemas/schemaTemplates';

const CURRENCY_MARKERS: [RegExp, string][] = [
  [/€|\bEUR\b/i, 'EUR'],
  [/\bCHF\b|\bFr\./i, 'CHF'],
  [/£|\bGBP\b/i, 'GBP'],
  [/\$|\bUSD\b/i, 'USD'],
];

/** Currency written next to an amount; null when none is visible (then it is not summed). */
export function currencyOf(text: string): string | null {
  for (const [pattern, code] of CURRENCY_MARKERS) {
    if (pattern.test(text)) return code;
  }
  return null;
}

/** A currency field value as an ISO code: a 3-letter code or a known symbol. */
export function currencyCode(text: string): string | null {
  const trimmed = text.trim();
  return /^[A-Za-z]{3}$/.test(trimmed) ? trimmed.toUpperCase() : currencyOf(trimmed);
}

interface CurrencyTotals {
  /** Sum per currency code; amounts of different currencies are never added together. */
  totals: Map<string, number>;
  /** Values that could not be counted: no number or no currency. */
  uncounted: number;
}

export function currencyTotals(rows: readonly DataViewRowDto[], key: string): CurrencyTotals {
  const totals = new Map<string, number>();
  let uncounted = 0;
  for (const row of rows) {
    const cell: DataViewCellDto | undefined = Object.hasOwn(row.values, key)
      ? row.values[key]
      : undefined;
    if (!cell) continue;
    const documentCurrency = Object.hasOwn(row.values, CURRENCY_FIELD_KEY)
      ? row.values[CURRENCY_FIELD_KEY]
      : undefined;
    const currency =
      currencyOf(cell.text) ?? (documentCurrency ? currencyCode(documentCurrency.text) : null);
    if (cell.numeric === null || currency === null) {
      uncounted += 1;
      continue;
    }
    totals.set(currency, (totals.get(currency) ?? 0) + cell.numeric);
  }
  return { totals, uncounted };
}

/** Byte order mark so spreadsheet apps read the file as UTF-8. */
const BOM = String.fromCharCode(0xfeff);

function csvCell(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Semicolon CSV (opens in German spreadsheet apps) with the source document per row. */
export function dataViewCsv(view: DataViewDto, rows: readonly DataViewRowDto[]): string {
  const header = ['document_id', 'document', ...view.columns.map((c) => c.label), 'revision'];
  const lines = [header.map(csvCell).join(';')];
  for (const row of rows) {
    lines.push(
      [
        row.documentId,
        row.title,
        ...view.columns.map((c) =>
          Object.hasOwn(row.values, c.key) ? row.values[c.key].text : ''
        ),
        row.publishedRevision === null ? '' : String(row.publishedRevision),
      ]
        .map(csvCell)
        .join(';')
    );
  }
  const newline = '\r\n';
  return `${BOM}${lines.join(newline)}${newline}`;
}
