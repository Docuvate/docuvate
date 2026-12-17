// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { assertDateRange, currencyOfAmountText } from './deadlines.service.js';

describe('deadline helpers', () => {
  it('reads currencies from amount text', () => {
    expect(currencyOfAmountText('39,99 €')).toBe('EUR');
    expect(currencyOfAmountText('USD 10')).toBe('USD');
    expect(currencyOfAmountText('10,00')).toBeNull();
  });

  it('validates ranges', () => {
    expect(() => {
      assertDateRange('2027-01-01', '2027-12-31');
    }).not.toThrow();
    expect(() => {
      assertDateRange('2027-12-31', '2027-01-01');
    }).toThrow();
    expect(() => {
      assertDateRange('2027-01-01', '2031-01-01');
    }).toThrow();
    expect(() => {
      assertDateRange('01.01.2027', '2027-01-02');
    }).toThrow();
  });
});
