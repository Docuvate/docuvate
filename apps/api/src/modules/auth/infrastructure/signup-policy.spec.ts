// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubPgPool } from '../../../shared/infrastructure/database/pg-pool.spec-util.js';
import { hasAnyUser, isClosedBeta, isSignupPermitted } from './signup-policy.js';

describe('signup policy', () => {
  const originalAllow = process.env['DV_ALLOW_SIGNUP'];
  const originalBeta = process.env['DOCUVATE_CLOSED_BETA'];
  const originalBootstrap = process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'];

  afterEach(() => {
    if (originalAllow === undefined) {
      delete process.env['DV_ALLOW_SIGNUP'];
    } else {
      process.env['DV_ALLOW_SIGNUP'] = originalAllow;
    }
    if (originalBeta === undefined) {
      delete process.env['DOCUVATE_CLOSED_BETA'];
    } else {
      process.env['DOCUVATE_CLOSED_BETA'] = originalBeta;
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

  describe('closed beta', () => {
    it('ignores DV_ALLOW_SIGNUP=true once a user exists', async () => {
      process.env['DOCUVATE_CLOSED_BETA'] = 'true';
      process.env['DV_ALLOW_SIGNUP'] = 'true';
      await expect(isSignupPermitted(poolWithUserExists(true))).resolves.toBe(false);
    });

    it('lets only the bootstrap address register on an empty instance', async () => {
      process.env['DOCUVATE_CLOSED_BETA'] = 'true';
      process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'] = 'Admin@Example.com';
      delete process.env['DV_ALLOW_SIGNUP'];
      const pool = poolWithUserExists(false);
      await expect(isSignupPermitted(pool, ' admin@example.com ')).resolves.toBe(true);
      await expect(isSignupPermitted(pool, 'someone@example.com')).resolves.toBe(false);
      await expect(isSignupPermitted(pool)).resolves.toBe(true);
    });

    it('lets nobody register without a bootstrap address', async () => {
      process.env['DOCUVATE_CLOSED_BETA'] = 'true';
      delete process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'];
      await expect(isSignupPermitted(poolWithUserExists(false), 'a@example.com')).resolves.toBe(
        false
      );
    });

    it('closes the bootstrap address once a user exists', async () => {
      process.env['DOCUVATE_CLOSED_BETA'] = 'true';
      process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'] = 'admin@example.com';
      await expect(isSignupPermitted(poolWithUserExists(true), 'admin@example.com')).resolves.toBe(
        false
      );
    });

    it('stays closed on an empty instance when DV_ALLOW_SIGNUP=false', async () => {
      process.env['DOCUVATE_CLOSED_BETA'] = 'true';
      process.env['DOCUVATE_BOOTSTRAP_ADMIN_EMAIL'] = 'admin@example.com';
      process.env['DV_ALLOW_SIGNUP'] = 'false';
      await expect(isSignupPermitted(poolWithUserExists(false))).resolves.toBe(false);
    });

    it.each([
      ['true', true],
      ['1', true],
      ['YES', true],
      ['false', false],
      [undefined, false],
    ])('reads DOCUVATE_CLOSED_BETA=%s as %s', (value, expected) => {
      expect(isClosedBeta(value === undefined ? {} : { DOCUVATE_CLOSED_BETA: value })).toBe(
        expected
      );
    });
  });
});
