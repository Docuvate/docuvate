// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Last day on which a notice must arrive so that a contract ends on a given day.
 * Dates are plain calendar days (YYYY-MM-DD), without time or zone.
 */
export type NoticeUnit = 'days' | 'weeks' | 'months';

const DAY_MS = 86_400_000;

function parse(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  // 2027-02-30 would silently become March.
  return Number.isNaN(date.getTime()) || isoDay(date) !== iso ? null : date;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The day the notice arrives does not count, and a period of months ends on the day with the same
 * number, or on the last day of a shorter month (§§ 187, 188 BGB). So this is the latest day that,
 * moved forward by the notice period, is not after the end of the contract.
 */
export function lastNoticeDay(end: string, amount: number, unit: NoticeUnit): string | null {
  const date = parse(end);
  if (!date || !Number.isInteger(amount) || amount < 0 || amount > 3650) return null;
  if (unit !== 'months') {
    return isoDay(new Date(date.getTime() - amount * (unit === 'weeks' ? 7 : 1) * DAY_MS));
  }
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const lastOf = (m: number) => new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
  const day = date.getUTCDate() === lastOf(month) ? 31 : date.getUTCDate();
  return isoDay(new Date(Date.UTC(year, month - amount, Math.min(day, lastOf(month - amount)))));
}

/** Whole days from one calendar day to another; negative when `to` lies in the past. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Today on the visitor's own calendar. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function icsText(value: string): string {
  return value.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
}

/** RFC 5545: lines are at most 75 octets, continued with a leading space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  for (const char of line) {
    if (new TextEncoder().encode(current + char).length > 74) {
      out.push(current);
      current = ' ';
    }
    current += char;
  }
  return [...out, current].join('\r\n');
}

/** One all-day calendar entry with a reminder two weeks ahead. */
export function noticeCalendar(input: {
  day: string;
  title: string;
  description: string;
  now?: Date;
}): string {
  const next = isoDay(new Date(Date.parse(`${input.day}T00:00:00Z`) + DAY_MS));
  const compact = (iso: string) => iso.replaceAll('-', '');
  const stamp = (input.now ?? new Date()).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Docuvate//Notice period//DE',
    'BEGIN:VEVENT',
    `UID:${stamp}-${compact(input.day)}@docuvate.de`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(input.day)}`,
    `DTEND;VALUE=DATE:${compact(next)}`,
    `SUMMARY:${icsText(input.title)}`,
    `DESCRIPTION:${icsText(input.description)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P14D',
    `DESCRIPTION:${icsText(input.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
