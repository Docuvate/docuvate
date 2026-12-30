// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { signInProtection } from './sign-in-protection.plugin.js';

describe('signInProtection rate limits', () => {
  const { rateLimit } = signInProtection({} as pg.Pool);
  const limit = (path: string) => rateLimit.find((rule) => rule.pathMatcher(path));

  it('leaves room for every page load, and little for guessing passwords', () => {
    expect(limit('/sign-in-protection/state')).toMatchObject({ window: 10, max: 100 });
    expect(limit('/sign-in-protection/confirm')).toMatchObject({ window: 60, max: 10 });
    expect(limit('/sign-in-protection/recovery-codes')).toMatchObject({ window: 60, max: 10 });
    // better-auth's own rule for /sign-in stays in force.
    expect(limit('/sign-in/recovery-code')).toBeUndefined();
  });
});
