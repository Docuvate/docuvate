// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubPgPool } from '../../../shared/infrastructure/database/pg-pool.spec-util.js';
import { hasAnyUser, isSignupPermitted } from './signup-policy.js';

describe('signup policy', () => {
  const originalAllow = process.env['DV_ALLOW_SIGNUP'];
  const originalBootstrap = process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'];

  afterEach(() => {
    if (originalAllow === undefined) {
      delete process.env['DV_ALLOW_SIGNUP'];
    } else {
      process.env['DV_ALLOW_SIGNUP'] = originalAllow;
    }
    if (originalBootstrap === undefined) {
      delete process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'];
    } else {
      process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'] = originalBootstrap;
    }
    vi.restoreAllMocks();
  });

  function poolWithUserExists(exists: boolean) {
    return stubPgPool({
      query: vi.fn().mockResolvedValue({ rows: [{ exists }] }),
    });
  }

  it('allows signup when no users exist (default mode)', async () => {
    delete process.env['DV_ALLOW_SIGNUP'];
    const pool = poolWithUserExists(false);
    await expect(isSignupPermitted(pool)).resolves.toBe(true);
  });

  it('denies signup after first user when DV_ALLOW_SIGNUP is unset', async () => {
    delete process.env['DV_ALLOW_SIGNUP'];
    const pool = poolWithUserExists(true);
    await expect(isSignupPermitted(pool)).resolves.toBe(false);
  });

  it('allows signup when DV_ALLOW_SIGNUP=true even with users', async () => {
    process.env['DV_ALLOW_SIGNUP'] = 'true';
    const pool = poolWithUserExists(true);
    await expect(isSignupPermitted(pool)).resolves.toBe(true);
  });

  it('denies signup when DV_ALLOW_SIGNUP=false', async () => {
    process.env['DV_ALLOW_SIGNUP'] = 'false';
    const pool = poolWithUserExists(false);
    await expect(isSignupPermitted(pool)).resolves.toBe(false);
  });

  it('hasAnyUser reads EXISTS from user table', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ exists: true }] });
    const pool = stubPgPool({ query });
    await expect(hasAnyUser(pool)).resolves.toBe(true);
    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM "user"'));
  });

  describe('bootstrap address', () => {
    beforeEach(() => {
      process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'] = 'Admin@Example.com';
      delete process.env['DV_ALLOW_SIGNUP'];
    });

    it.each([undefined, 'true'])(
      'lets only that address create the first account (DV_ALLOW_SIGNUP=%s)',
      async (allow) => {
        if (allow) process.env['DV_ALLOW_SIGNUP'] = allow;
        const pool = poolWithUserExists(false);
        await expect(isSignupPermitted(pool, ' admin@example.com ')).resolves.toBe(true);
        await expect(isSignupPermitted(pool, 'someone@example.com')).resolves.toBe(false);
        await expect(isSignupPermitted(pool)).resolves.toBe(true);
      }
    );

    it('gives the address no special right once a user exists', async () => {
      await expect(isSignupPermitted(poolWithUserExists(true), 'admin@example.com')).resolves.toBe(
        false
      );
    });

    it('does not restrict open registration once a user exists', async () => {
      process.env['DV_ALLOW_SIGNUP'] = 'true';
      await expect(
        isSignupPermitted(poolWithUserExists(true), 'someone@example.com')
      ).resolves.toBe(true);
    });

    it('stays closed on an empty instance when DV_ALLOW_SIGNUP=false', async () => {
      process.env['DV_ALLOW_SIGNUP'] = 'false';
      await expect(isSignupPermitted(poolWithUserExists(false), 'admin@example.com')).resolves.toBe(
        false
      );
    });
  });
});
