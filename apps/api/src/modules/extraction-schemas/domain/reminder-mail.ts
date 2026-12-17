// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  DEADLINE_REMIND_DAYS,
  type DeadlineDto,
  SCHEMA_FIELD_ROLE_LABELS,
} from '@docuvate/contracts';

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round(
    (Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000
  );
}

/** Deadlines whose reminder day has come: between today and their role's lead time. */
export function remindersDue(items: readonly DeadlineDto[], today: string): DeadlineDto[] {
  return items.filter((item) => {
    const days = daysBetween(today, item.date);
    return days >= 0 && days <= DEADLINE_REMIND_DAYS[item.role];
  });
}

function germanDate(iso: string): string {
  return iso.split('-').reverse().join('.');
}

function when(days: number): string {
  if (days === 0) return 'heute';
  if (days === 1) return 'morgen';
  return `in ${String(days)} Tagen`;
}

function amount(item: DeadlineDto): string {
  if (!item.amount) return '';
  const n = item.amount.value.toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return ` · ${n}${item.amount.currency ? ` ${item.amount.currency}` : ''}`;
}

/** Plain-text digest; links point back to each document. */
export function reminderMail(
  items: readonly DeadlineDto[],
  options: { today: string; webOrigin: string }
): { subject: string; text: string } {
  const origin = options.webOrigin.replace(/\/$/, '');
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
  const subject =
    sorted.length === 1
      ? `Docuvate: ${SCHEMA_FIELD_ROLE_LABELS[sorted[0]?.role ?? 'due']} ${when(daysBetween(options.today, sorted[0]?.date ?? options.today))} – ${sorted[0]?.documentTitle ?? ''}`
      : `Docuvate: ${String(sorted.length)} Fristen stehen an`;
  const lines = sorted.map((item) => {
    const days = daysBetween(options.today, item.date);
    const unsure = item.confirmed ? '' : ' (von Docuvate erkannt, noch nicht bestätigt)';
    return `• ${SCHEMA_FIELD_ROLE_LABELS[item.role]} ${germanDate(item.date)} (${when(days)}): ${item.documentTitle}${amount(item)}${unsure}\n  ${origin}/doc/${item.documentId}`;
  });
  const text = [
    'Hallo,',
    '',
    sorted.length === 1 ? 'diese Frist steht bald an:' : 'diese Fristen stehen bald an:',
    '',
    ...lines,
    '',
    `Alle Fristen: ${origin}/deadlines`,
    '',
    `Du bekommst diese Mail, weil du Erinnerungen in Docuvate eingeschaltet hast. Abschalten: ${origin}/deadlines`,
  ].join('\n');
  return { subject, text };
}
