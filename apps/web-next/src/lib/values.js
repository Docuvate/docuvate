// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Typed values: what a person types or a document says, read as date, number or amount. A value that
 * does not fit its type is refused with a reason. Dates are ISO strings (yyyy-mm-dd). */

const utc = (iso) => new Date(iso + 'T00:00:00Z');
const isoOf = (d) => d.toISOString().slice(0, 10);
/** Today where the person is, not in UTC. */
export function today(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
export function addDays(iso, n) {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return isoOf(d);
}
/** First day of the month n months away. */
export function addMonths(iso, n) {
  const d = utc(iso.slice(0, 8) + '01');
  d.setUTCMonth(d.getUTCMonth() + n);
  return isoOf(d);
}
/** The same day n months away, or the last day of that month when it is shorter. */
export function shiftMonth(iso, n) {
  const first = addMonths(iso, n);
  const last = addDays(addMonths(first, 1), -1);
  const same = first.slice(0, 8) + iso.slice(8);
  return same < last ? same : last;
}
/** Six weeks, Monday to Sunday, around the month of a day. */
export function monthGrid(iso) {
  const start = weekStart(iso.slice(0, 8) + '01');
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);
const daysUntil = (iso) => daysBetween(today(), iso);
export const weekStart = (iso) => addDays(iso, -((utc(iso).getUTCDay() + 6) % 7));
export const showDate = (iso, opts = { day: '2-digit', month: '2-digit', year: 'numeric' }) =>
  iso ? utc(iso).toLocaleDateString('de-DE', { timeZone: 'UTC', ...opts }) : '–';
export function dueText(iso) {
  const n = daysUntil(iso);
  if (n === 0) return 'heute';
  if (n === 1) return 'morgen';
  if (n === -1) return 'gestern';
  return n < 0 ? `vor ${-n} Tagen` : `in ${n} Tagen`;
}

const MONTHS = [
  'januar',
  'februar',
  'märz',
  'april',
  'mai',
  'juni',
  'juli',
  'august',
  'september',
  'oktober',
  'november',
  'dezember',
];
export function parseDate(text) {
  const s = String(text).trim().toLowerCase();
  let y, m, d, x;
  if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [, y, m, d] = x;
  else if ((x = s.match(/^(\d{1,2})[./]\s*(\d{1,2})[./]\s*(\d{4}|\d{2})$/))) [, d, m, y] = x;
  else if ((x = s.match(/^(\d{1,2})\.?\s+([a-zä]+)\s+(\d{4})$/)) && MONTHS.includes(x[2])) {
    d = x[1];
    m = MONTHS.indexOf(x[2]) + 1;
    y = x[3];
  } else return null;
  if (String(y).length === 2) y = '20' + y;
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const back = utc(iso);
  return !Number.isNaN(+back) && isoOf(back) === iso ? iso : null;
}

export const BAD_DATE = 'Das ist kein gültiges Datum. Beispiel: 31.01.2027';
/** What a person typed into a date field: '' when empty, null when it is no date. "31012027" counts. */
export function typedDate(text) {
  const t = String(text ?? '').trim();
  return t && parseDate(t.replace(/^(\d{2})(\d{2})(\d{4})$/, '$1.$2.$3'));
}

export function parseNumber(text) {
  let s = String(text ?? '').replace(/[€$£\s]|EUR|CHF|USD|GBP/gi, '');
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  if (comma > dot) s = s.replace(/\./g, '').replace(',', '.');
  // Dots in groups of three are thousands (1.234), otherwise the dot is the decimal point.
  else if (dot > comma)
    s = /^-?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function currencyOf(text) {
  const t = String(text ?? '');
  if (/€|\bEUR\b/i.test(t)) return 'EUR';
  if (/\bCHF\b/i.test(t)) return 'CHF';
  if (/\$|\bUSD\b/i.test(t)) return 'USD';
  if (/£|\bGBP\b/i.test(t)) return 'GBP';
  return null;
}

export const showNumber = (n, digits) =>
  n.toLocaleString('de-DE', {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
  });
export const showMoney = (v, cur) =>
  cur ? v.toLocaleString('de-DE', { style: 'currency', currency: cur }) : showNumber(v, 2);

/** A value read from a document as its type; null when it is none. */
export function typed(type, text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  if (type === 'date') return parseDate(t);
  if (type === 'decimal') return parseNumber(t);
  if (type === 'currency') {
    const v = parseNumber(t);
    return v === null ? null : { v, cur: currencyOf(t) };
  }
  return t;
}

/** A field of a document as text; what does not fit its type is shown as it was read. */
export function fieldText(f) {
  if (f.bad) return f.raw;
  if (f.value === null || f.value === undefined) return '';
  if (f.type === 'date') return showDate(f.value);
  if (f.type === 'currency') return showMoney(f.value, f.cur);
  if (f.type === 'decimal') return showNumber(f.value);
  return String(f.value);
}

/** Text typed by a person → { text } to store, or { error } saying why it does not fit. */
export function readValue(type, text, knownCurrency) {
  const t = String(text ?? '').trim();
  if (!t) return { error: 'Bitte einen Wert eingeben oder „Steht nicht drin“ wählen.' };
  if (type === 'date') {
    const v = parseDate(t);
    return v ? { text: showDate(v) } : { error: BAD_DATE };
  }
  if (type === 'decimal')
    return parseNumber(t) === null
      ? { error: 'Das ist keine Zahl. Beispiel: 1.234,56' }
      : { text: t };
  if (type === 'currency') {
    const v = parseNumber(t);
    if (v === null) return { error: 'Das ist kein Betrag. Beispiel: 84,20 €' };
    const cur = currencyOf(t) || knownCurrency;
    return cur
      ? { text: showMoney(v, cur) }
      : { error: 'Bitte die Währung dazuschreiben, zum Beispiel € oder CHF.' };
  }
  return { text: t };
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The name, or the name with the first free number: "Vertrag", "Vertrag 2", … */
export function freeName(name, taken) {
  const used = new Set(taken.map((x) => x.trim().toLowerCase()));
  let free = name;
  for (let n = 2; used.has(free.toLowerCase()); n++) free = `${name} ${n}`;
  return free;
}
