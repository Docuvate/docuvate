// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

/** Error code the sign-up endpoint returns while registration is invite-only. */
export const SIGNUP_DISABLED_ERROR_CODE = 'SIGNUP_DISABLED';

function explicitSignupFlag(env: NodeJS.ProcessEnv = process.env): 'open' | 'closed' | 'default' {
  const raw = env.DV_ALLOW_SIGNUP?.trim().toLowerCase();
  if (raw === 'true' || raw === '1' || raw === 'yes') {
    return 'open';
  }
  if (raw === 'false' || raw === '0' || raw === 'no') {
    return 'closed';
  }
  return 'default';
}

export async function hasAnyUser(pool: pg.Pool | pg.PoolClient): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM "user" LIMIT 1) AS exists`
  );
  return result.rows[0]?.exists;
}

function bootstrapAdminEmail(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.DOCUVATE_BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  return value === '' ? undefined : value;
}

/**
 * Default: invite-only after the first user exists unless DV_ALLOW_SIGNUP=true. With
 * DOCUVATE_BOOTSTRAP_ADMIN_EMAIL set, only that address can create the first account, which
 * becomes the administrator. Without an email the result says whether the form can be offered.
 */
export async function isSignupPermitted(
  pool: pg.Pool | pg.PoolClient,
  email?: string
): Promise<boolean> {
  const mode = explicitSignupFlag();
  if (mode === 'closed') {
    return false;
  }
  if (await hasAnyUser(pool)) {
    return mode === 'open';
  }
  const bootstrap = bootstrapAdminEmail();
  return !bootstrap || email === undefined || email.trim().toLowerCase() === bootstrap;
}
