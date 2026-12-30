// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubPgPool } from '../../../shared/infrastructure/database/pg-pool.spec-util.js';
import { AuthSignUpStatusPublicController } from './auth-public.controller.js';

describe('sign-up status', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { allow: '', users: false, expected: { selfRegistration: true, firstAccount: true } },
    { allow: '', users: true, expected: { selfRegistration: false, firstAccount: false } },
    { allow: 'true', users: true, expected: { selfRegistration: true, firstAccount: false } },
    { allow: 'false', users: false, expected: { selfRegistration: false, firstAccount: false } },
  ])('DV_ALLOW_SIGNUP=$allow, users=$users', async ({ allow, users, expected }) => {
    vi.stubEnv('DV_ALLOW_SIGNUP', allow);
    const pool = stubPgPool({ query: vi.fn().mockResolvedValue({ rows: [{ exists: users }] }) });
    await expect(new AuthSignUpStatusPublicController(pool).status()).resolves.toEqual({
      ...expected,
      emailVerification: false,
      termsUrl: null,
      privacyUrl: null,
    });
  });
});
