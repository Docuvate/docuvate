// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { type DeadlineDto, SCHEMA_FIELD_ROLE_LABELS } from '@docuvate/contracts';

/** RFC 5545 text escaping. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** Folds content lines at 75 octets (RFC 5545 §3.1) without splitting UTF-8 characters. */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, 'utf8');
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, '');
}

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function stamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

function formatAmount(amount: NonNullable<DeadlineDto['amount']>): string {
  const n = amount.value.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount.currency ? `${n} ${amount.currency}` : n;
}

/** Days before the date when calendars that honour alarms in subscriptions should remind. */
const REMIND_DAYS: Partial<Record<DeadlineDto['role'], number>> = {
  due: 3,
  deadline: 3,
  notice_deadline: 14,
  term_end: 30,
};

export function deadlinesToIcs(
  items: readonly DeadlineDto[],
  options: { webOrigin: string; now?: Date }
): string {
  const now = stamp(options.now ?? new Date());
  const origin = options.webOrigin.replace(/\/$/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Docuvate//Fristen//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Docuvate – Fristen',
    'X-WR-CALDESC:Fristen und Termine aus deinen Dokumenten',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
    'X-PUBLISHED-TTL:PT6H',
  ];
  for (const item of items) {
    const role = SCHEMA_FIELD_ROLE_LABELS[item.role];
    const amount = item.amount ? ` · ${formatAmount(item.amount)}` : '';
    const unsure = item.confirmed ? '' : ' (unbestätigt)';
    const link = `${origin}/doc/${item.documentId}`;
    const description = [
      `${item.schemaName} · ${item.fieldLabel}`,
      item.confirmed ? 'Bestätigt.' : 'Von Docuvate erkannt, noch nicht bestätigt.',
      link,
    ].join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.documentId}-${item.fieldKey}@docuvate`,
      `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${compactDate(item.date)}`,
      `DTEND;VALUE=DATE:${compactDate(nextDay(item.date))}`,
      `SUMMARY:${escapeText(`${role}: ${item.documentTitle}${amount}${unsure}`)}`,
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${link}`,
      'TRANSP:TRANSPARENT'
    );
    const remind = REMIND_DAYS[item.role];
    if (remind) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(`${role}: ${item.documentTitle}`)}`,
        `TRIGGER:-P${String(remind)}D`,
        'END:VALARM'
      );
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
