// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { generateRecoveryCodes, hashRecoveryCode } from './recovery-codes.js';

describe('recovery codes', () => {
  it('makes ten different codes', () => {
    const codes = generateRecoveryCodes();
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}$/);
  });

  it('accepts a code however it is typed, but only for its person', () => {
    const stored = hashRecoveryCode('s', 'u1', 'abcde-fgh23');
    expect(hashRecoveryCode('s', 'u1', ' ABCDE FGH23 ')).toBe(stored);
    expect(hashRecoveryCode('s', 'u2', 'abcde-fgh23')).not.toBe(stored);
    expect(hashRecoveryCode('other', 'u1', 'abcde-fgh23')).not.toBe(stored);
  });
});
