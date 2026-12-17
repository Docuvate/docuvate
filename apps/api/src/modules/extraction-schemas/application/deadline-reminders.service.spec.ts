// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { localDayAndHour } from './deadline-reminders.service.js';

describe('localDayAndHour', () => {
  it('uses Berlin time across midnight and daylight saving', () => {
    expect(localDayAndHour(new Date('2026-12-31T23:30:00Z'))).toEqual({
      day: '2027-01-01',
      hour: 0,
    });
    expect(localDayAndHour(new Date('2027-07-01T05:00:00Z'))).toEqual({
      day: '2027-07-01',
      hour: 7,
    });
  });
});
