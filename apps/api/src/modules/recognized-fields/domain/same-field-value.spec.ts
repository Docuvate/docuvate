// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { sameFieldValue } from './same-field-value.js';

describe('sameFieldValue', () => {
  it.each([
    ['1.231,06 EUR', '1231.06', 'currency', true],
    ['1.231,06 EUR', '1.231,06 USD', 'currency', false],
    ['1.231,06 EUR', '1.231,60 EUR', 'currency', false],
    ['03.12.2026', '2026-12-03', 'date', true],
    ['03.12.2026', '12.03.2026', 'date', false],
    ['Muster  GmbH', 'muster gmbh', 'text', true],
    ['RE-1', 'RE-2', 'text', false],
    ['', '', 'text', false],
  ] as const)('%s / %s as %s: %s', (a, b, type, expected) => {
    expect(sameFieldValue(a, b, type)).toBe(expected);
  });
});
