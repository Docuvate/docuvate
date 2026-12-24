// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The one place that reads dates, shared by the API and the web app. `new Date(text)` is no
 * substitute: it reads 03/04/2026 in US order, moves days with the time zone, turns 31.02. into
 * March and knows no German. No lookbehind: a browser without it could not load the web app. */

const MONTHS: readonly (readonly string[])[] = [
  ['januar', 'january', 'jänner'],
  ['februar', 'february', 'feber'],
  ['märz', 'maerz', 'march', 'mrz'],
  ['april'],
  ['mai', 'may'],
  ['juni', 'june'],
  ['juli', 'july'],
  ['august'],
  ['september'],
  ['oktober', 'october'],
  ['november'],
  ['dezember', 'december'],
];

/** ISO date, or null when the day does not exist (31.02.) and the database would reject it. */
function isoDate(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (year < 1000 || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d.toISOString().slice(0, 10);
}

/** Month of a name or its abbreviation ("Dez", "Sept", "Okt"), else 0, which is no month. */
function monthOfWord(word: string): number {
  const w = word.toLowerCase();
  return MONTHS.findIndex((names) => names.some((name) => name.startsWith(w))) + 1;
}

const fullYear = (text: string): number => {
  const n = Number(text);
  if (text.length > 2) return n;
  return n >= 70 ? 1900 + n : 2000 + n;
};

interface DatePattern {
  /** The first group is what stands before the date. */
  re: RegExp;
  read: (m: RegExpMatchArray) => string | null;
}

/** 31.12.2026, 31/12/2026, 31-12-2026: day before month. */
const dayMonthYear = (separator: '.' | '/' | '-'): DatePattern => {
  const s = separator === '.' ? '\\.' : separator;
  return {
    re: new RegExp(
      `(^|[^\\d${s}])(\\d{1,2})${s}\\s?(\\d{1,2})${s}\\s?(\\d{4}|\\d{2})(?![\\d${s}]*\\d)`,
      'gu'
    ),
    read: (m) => {
      const year = fullYear(m[4]!);
      const iso = isoDate(year, Number(m[3]), Number(m[2]));
      // 12/31/2026 has only one reading, the US one. Dots are never written in that order.
      return iso ?? (separator === '.' ? null : isoDate(year, Number(m[2]), Number(m[3])));
    },
  };
};

/** Every way a date is written in German and English documents. */
const DATE_PATTERNS: readonly DatePattern[] = [
  {
    re: /(^|\D)(\d{4})([-/.])(\d{1,2})\3(\d{1,2})(?!\d)/gu,
    read: (m) => isoDate(Number(m[2]), Number(m[4]), Number(m[5])),
  },
  dayMonthYear('.'),
  dayMonthYear('/'),
  dayMonthYear('-'),
  {
    // 31. Dezember 2026, 31-Dec-2026, 31st of December, 2026
    re: /(^|\D)(\d{1,2})(?:\.|st|nd|rd|th)?[\s-]*(?:of\s+)?(\p{L}{3,})\.?[\s,-]+(\d{4})(?!\d)/giu,
    read: (m) => isoDate(Number(m[4]), monthOfWord(m[3]!), Number(m[2])),
  },
  {
    // December 31, 2026, Dec. 31st 2026
    re: /(^|\P{L})(\p{L}{3,})\.?\s*(\d{1,2})(?:st|nd|rd|th)?[\s,.]+(\d{4})(?!\d)/giu,
    read: (m) => isoDate(Number(m[4]), monthOfWord(m[2]!), Number(m[3])),
  },
];

function datesIn(text: string): { iso: string; written: string }[] {
  const found: { iso: string; written: string }[] = [];
  for (const { re, read } of DATE_PATTERNS) {
    for (const m of text.matchAll(re)) {
      const iso = read(m);
      if (iso) found.push({ iso, written: m[0].slice(m[1]!.length) });
    }
  }
  return found;
}

/**
 * The one date named in a value such as "19.12.26", "December 31, 2026", "zum 31. Dez. 2026" or
 * "04.04.2023 14:58:00", as yyyy-mm-dd. Null when there is none, when the day does not exist, or
 * when several different dates make the value ambiguous.
 */
export function parseDateValue(text: string): string | null {
  const found = new Set(datesIn(text.normalize('NFKC')).map((d) => d.iso));
  return found.size === 1 ? [...found][0]! : null;
}

/** True when the value is a real calendar date and nothing else; rejects label bleed-through. */
export function isPlausibleExtractedDateValue(raw: string): boolean {
  const value = raw.normalize('NFKC').trim();
  return datesIn(value).some((d) => d.written === value);
}
