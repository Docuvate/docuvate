// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CustomFieldType } from '@docuvate/contracts';

import { normalizeFieldValue } from '../../search/domain/normalize-field-value.js';

const CURRENCIES: [RegExp, string][] = [
  [/€|\bEUR\b/i, 'EUR'],
  [/\$|\bUSD\b/i, 'USD'],
  [/£|\bGBP\b/i, 'GBP'],
  [/\bCHF\b/i, 'CHF'],
];
const currencyOf = (value: string): string | null =>
  CURRENCIES.find(([pattern]) => pattern.test(value))?.[1] ?? null;

/** Whether two spellings mean the same value: amounts by number, dates by day, text by words. */
export function sameFieldValue(a: string, b: string, fieldType: CustomFieldType): boolean {
  const left = normalizeFieldValue(a, fieldType);
  const right = normalizeFieldValue(b, fieldType);
  if (!left.displayValue || !right.displayValue) return false;
  if (left.numeric !== null && right.numeric !== null) {
    const [from, to] = [currencyOf(a), currencyOf(b)];
    // A missing currency is not a contradiction; two different ones are.
    if (fieldType === 'currency' && from && to && from !== to) return false;
    return Math.abs(left.numeric - right.numeric) < 0.005;
  }
  if (left.dateIso !== null && right.dateIso !== null) return left.dateIso === right.dateIso;
  const words = (text: string | null) => (text ?? '').split(/\s+/).filter(Boolean).join(' ');
  return words(left.textNorm) !== '' && words(left.textNorm) === words(right.textNorm);
}
