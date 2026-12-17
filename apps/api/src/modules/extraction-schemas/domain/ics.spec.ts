// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DeadlineDto } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { deadlinesToIcs } from './ics.js';

const base: DeadlineDto = {
  documentId: 'd1',
  documentTitle: 'Vertrag, Telekom; Mobilfunk',
  schemaId: 's1',
  schemaName: 'Vertrag',
  fieldKey: 'kuendbar_bis',
  fieldLabel: 'Kündbar bis',
  role: 'notice_deadline',
  date: '2027-02-28',
  confirmed: false,
  confidence: 0.7,
  amount: { value: 1234.5, currency: 'EUR', role: 'payable', confirmed: true },
};

describe('deadlinesToIcs', () => {
  const ics = deadlinesToIcs([base], {
    webOrigin: 'https://app.example.test/',
    now: new Date('2026-12-18T10:00:00Z'),
  });
  const unfolded = ics.replace(/\r\n /g, '');

  it('writes an all-day event ending the next day, with CRLF line endings', () => {
    expect(ics.split('\r\n').at(-1)).toBe('');
    expect(unfolded).toContain('DTSTART;VALUE=DATE:20270228');
    expect(unfolded).toContain('DTEND;VALUE=DATE:20270301');
    expect(unfolded).toContain('UID:d1-kuendbar_bis@docuvate');
    expect(unfolded).toContain('DTSTAMP:20261218T100000Z');
  });

  it('escapes text, names the role and amount, and marks unconfirmed values', () => {
    expect(unfolded).toContain(
      'SUMMARY:Kündbar bis: Vertrag\\, Telekom\\; Mobilfunk · 1.234\\,50 EUR (unbestätigt)'
    );
    expect(unfolded).toContain('URL:https://app.example.test/doc/d1');
    expect(unfolded).toContain('TRIGGER:-P14D');
  });

  it('folds lines at 75 octets', () => {
    for (const line of ics.split('\r\n'))
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
  });
});
