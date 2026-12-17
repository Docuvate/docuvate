// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DeadlineDto } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { reminderMail, remindersDue } from './reminder-mail.js';

function item(date: string, role: DeadlineDto['role'], title = 'Vertrag'): DeadlineDto {
  return {
    documentId: `d-${date}-${role}`,
    documentTitle: title,
    schemaId: 's',
    schemaName: 'Vertrag',
    fieldKey: role,
    fieldLabel: role,
    role,
    date,
    confirmed: role !== 'due',
    confidence: null,
    amount:
      role === 'due' ? { value: 39.99, currency: 'EUR', role: 'payable', confirmed: true } : null,
  };
}

describe('remindersDue', () => {
  it('picks deadlines inside their role lead time, never past ones', () => {
    const items = [
      item('2027-01-04', 'due'), // 3 days: due (3)
      item('2027-01-05', 'due'), // 4 days: not yet
      item('2027-01-15', 'notice_deadline'), // 14 days: due (14)
      item('2027-01-31', 'term_end'), // 30 days: due (30)
      item('2027-01-01', 'appointment'), // today
      item('2026-12-31', 'due'), // past
    ];
    expect(remindersDue(items, '2027-01-01').map((d) => d.documentId)).toEqual([
      'd-2027-01-04-due',
      'd-2027-01-15-notice_deadline',
      'd-2027-01-31-term_end',
      'd-2027-01-01-appointment',
    ]);
  });
});

describe('reminderMail', () => {
  it('writes one line per deadline with date, distance, amount, link and opt-out', () => {
    const mail = reminderMail(
      [item('2027-01-15', 'notice_deadline', 'Mobilfunk'), item('2027-01-04', 'due', 'Rechnung')],
      {
        today: '2027-01-01',
        webOrigin: 'https://app.example.test/',
      }
    );
    expect(mail.subject).toBe('Docuvate: 2 Fristen stehen an');
    expect(mail.text).toContain(
      '• Fälligkeit 04.01.2027 (in 3 Tagen): Rechnung · 39,99 EUR (von Docuvate erkannt, noch nicht bestätigt)'
    );
    expect(mail.text).toContain(
      '• Kündbar bis 15.01.2027 (in 14 Tagen): Mobilfunk\n  https://app.example.test/doc/d-2027-01-15-notice_deadline'
    );
    expect(mail.text.indexOf('Rechnung')).toBeLessThan(mail.text.indexOf('Mobilfunk'));
    expect(mail.text).toContain('Abschalten: https://app.example.test/deadlines');
  });

  it('names a single deadline in the subject', () => {
    expect(
      reminderMail([item('2027-01-02', 'appointment', 'Lieferung')], {
        today: '2027-01-01',
        webOrigin: 'https://x',
      }).subject
    ).toBe('Docuvate: Termin morgen – Lieferung');
  });
});
