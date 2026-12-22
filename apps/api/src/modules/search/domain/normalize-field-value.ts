// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { normalizeSearchText } from './normalize-search-text.js';

export type NormalizedFieldKind = 'text' | 'number' | 'currency' | 'date';

interface NormalizedFieldValue {
  kind: NormalizedFieldKind;
  displayValue: string;
  textNorm: string | null;
  numeric: number | null;
  dateIso: string | null;
}

const MONTH_DE: Record<string, number> = {
  januar: 1,
  februar: 2,
  maerz: 3,
  märz: 3,
  april: 4,
  mai: 5,
  juni: 6,
  juli: 7,
  august: 8,
  september: 9,
  oktober: 10,
  november: 11,
  dezember: 12,
};

const MONTH_EN: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

/** ISO date, or null when the day does not exist (31.02.) and the database would reject it. */
function isoDate(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (year < 1000 || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
}

function monthOfWord(word: string): number | null {
  const w = word.toLowerCase().normalize('NFKC');
  const exact = MONTH_DE[w] ?? MONTH_EN[w];
  if (exact) return exact;
  // Abbreviations: "Dez", "Sept", "Okt".
  if (w.length < 3) return null;
  const hit = [...Object.entries(MONTH_DE), ...Object.entries(MONTH_EN)].find(([name]) =>
    name.startsWith(w)
  );
  return hit ? hit[1] : null;
}

const fullYear = (text: string): number => {
  const n = Number(text);
  if (text.length > 2) return n;
  return n >= 70 ? 1900 + n : 2000 + n;
};

/** Every way a date is written in German and English documents; day before month. */
const DATE_PATTERNS: readonly { re: RegExp; read: (m: RegExpMatchArray) => string | null }[] = [
  {
    re: /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/gu,
    read: (m) => isoDate(Number(m[1]), Number(m[2]), Number(m[3])),
  },
  {
    re: /(?<![\d.])(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?![\d.]*\d)/gu,
    read: (m) => isoDate(fullYear(m[3]), Number(m[2]), Number(m[1])),
  },
  {
    re: /(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/gu,
    read: (m) => isoDate(Number(m[3]), Number(m[2]), Number(m[1])),
  },
  {
    re: /(?<!\d)(\d{1,2})\.?\s*(\p{L}{3,})\.?\s+(\d{4})(?!\d)/gu,
    read: (m) => {
      const month = monthOfWord(m[2]);
      return month ? isoDate(Number(m[3]), month, Number(m[1])) : null;
    },
  },
  {
    re: /(?<!\p{L})(\p{L}{3,})\.?\s+(\d{1,2}),?\s+(\d{4})(?!\d)/gu,
    read: (m) => {
      const month = monthOfWord(m[1]);
      return month ? isoDate(Number(m[3]), month, Number(m[2])) : null;
    },
  },
];

/**
 * The one date named in a value such as "19.12.26", "zum 31. Dez. 2026" or "04.04.2023 14:58:00".
 * Null when there is none, or when several different dates make the value ambiguous.
 */
export function parseDateValue(text: string): string | null {
  const found = new Set<string>();
  for (const { re, read } of DATE_PATTERNS) {
    for (const m of text.matchAll(re)) {
      const iso = read(m);
      if (iso) found.add(iso);
    }
  }
  return found.size === 1 ? [...found][0] : null;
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
  // Thousands written with a space or apostrophe: "1 644,76", "1'644.76".
  s = s.replace(/(?<![\d.,])\d{1,3}(?:[ '’]\d{3})+(?!\d)/g, (group) => group.replace(/[ '’]/g, ''));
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
  } else if (/^-?[1-9]\d{0,2}(?:\.\d{3})+$/.test(num)) {
    // German grouping without decimals: "1.644" is one thousand six hundred forty-four.
    num = num.replace(/\./g, '');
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

/** Whether a value can be read as its field's type. Empty means "not in the document" and fits. */
export function valueFitsFieldType(value: string, fieldType: NormalizedFieldKind): boolean {
  if (fieldType === 'text' || !value.trim()) return true;
  const { numeric, dateIso } = normalizeFieldValue(value, fieldType);
  return fieldType === 'date' ? dateIso !== null : numeric !== null;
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
