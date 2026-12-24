// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { parseDateValue } from '@docuvate/contracts';

import { normalizeSearchText } from './normalize-search-text.js';

export type NormalizedFieldKind = 'text' | 'number' | 'currency' | 'date';

interface NormalizedFieldValue {
  kind: NormalizedFieldKind;
  displayValue: string;
  textNorm: string | null;
  numeric: number | null;
  dateIso: string | null;
}

/** A search query counts as a date only when it is nothing but a date. */
function parseDateQuery(text: string): string | null {
  return /^(\d{1,2}\.\d{1,2}\.\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\.\s*\p{L}+\s+\d{4}|\p{L}+\s+\d{1,2},?\s+\d{4})$/u.test(
    text
  )
    ? parseDateValue(text)
    : null;
}

function parseAmount(text: string): number | null {
  let s = text.trim();
  s = s.replace(/\s*(€|eur|euro|usd|\$|gbp|£)\s*/gi, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  const match = /(-?\d[\d.,]*)/.exec(s);
  if (!match) return null;
  let num = match[1];
  const hasComma = num.includes(',');
  const hasDot = num.includes('.');
  if (hasComma && hasDot) {
    if (num.lastIndexOf(',') > num.lastIndexOf('.')) {
      num = num.replace(/\./g, '').replace(',', '.');
    } else {
      num = num.replace(/,/g, '');
    }
  } else if (hasComma) {
    num = num.replace(',', '.');
  }
  const n = Number(num);
  return Number.isFinite(n) ? n : null;
}

/** Normalize extracted/custom field values for exact (number/date) and fuzzy (text) search legs. */
export function normalizeFieldValue(
  raw: string,
  fieldType: NormalizedFieldKind
): NormalizedFieldValue {
  const displayValue = raw.trim();
  if (!displayValue) {
    return { kind: fieldType, displayValue: '', textNorm: null, numeric: null, dateIso: null };
  }

  if (fieldType === 'date') {
    const dateIso = parseDateValue(displayValue);
    return {
      kind: 'date',
      displayValue,
      textNorm: normalizeSearchText(displayValue),
      numeric: null,
      dateIso,
    };
  }

  if (fieldType === 'number' || fieldType === 'currency') {
    const numeric = parseAmount(displayValue);
    return {
      kind: fieldType,
      displayValue,
      textNorm: normalizeSearchText(displayValue),
      numeric,
      dateIso: null,
    };
  }

  return {
    kind: 'text',
    displayValue,
    textNorm: normalizeSearchText(displayValue),
    numeric: null,
    dateIso: null,
  };
}

/** False for a value that is none of its type, for example a name in a date or amount field. */
export function valueFitsFieldType(raw: string, fieldType: NormalizedFieldKind): boolean {
  const v = normalizeFieldValue(raw, fieldType);
  if (fieldType === 'date') return v.dateIso !== null;
  return fieldType === 'text' || v.numeric !== null;
}

/** Digits only — used so query `1234` matches stored `1.234,56` on amount fields. */
export function digitsOnlyForSearch(raw: string): string {
  return raw.replace(/\D/g, '');
}

/** Parse a user query token as amount or date for field-scoped / free-text legs. */
export function parseQueryScalarProbe(raw: string): {
  numeric: number | null;
  dateIso: string | null;
  textProbe: string;
  digits: string;
} {
  const trimmed = raw.trim();
  const dateIso = parseDateQuery(trimmed);
  const numeric = parseAmount(trimmed);
  return {
    numeric,
    dateIso,
    textProbe: normalizeSearchText(trimmed),
    digits: digitsOnlyForSearch(trimmed),
  };
}
