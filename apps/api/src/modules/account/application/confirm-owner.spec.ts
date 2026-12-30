// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it, vi } from 'vitest';

import { stubPgPool } from '../../../shared/infrastructure/database/pg-pool.spec-util.js';
import { assertConfirmed } from './confirm-owner.js';

const pool = (password: string | null) =>
  stubPgPool({
    query: vi.fn().mockResolvedValue({ rows: [{ email: 'Erika@Example.com', password }] }),
  });
const verify = (hash: string, password: string) => Promise.resolve(hash === `hash:${password}`);

describe('confirming a request about the own account', () => {
  it('needs the right password when there is one; the address is not enough', async () => {
    const withPassword = pool('hash:geheim');
    await expect(
      assertConfirmed(withPassword, 'u1', { password: 'geheim' }, verify)
    ).resolves.toBeUndefined();
    for (const proof of [{ password: 'falsch' }, { email: 'erika@example.com' }, {}]) {
      await expect(assertConfirmed(withPassword, 'u1', proof, verify)).rejects.toThrow(
        'account.errors.notConfirmed'
      );
    }
  });

  it('takes the address from people without a password', async () => {
    await expect(
      assertConfirmed(pool(null), 'u1', { email: ' erika@example.com ' }, verify)
    ).resolves.toBeUndefined();
    await expect(
      assertConfirmed(pool(null), 'u1', { email: 'max@example.com' }, verify)
    ).rejects.toThrow('account.errors.notConfirmed');
  });
});
