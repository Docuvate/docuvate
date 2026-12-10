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

/**
 * Closed beta (DOCUVATE_CLOSED_BETA=true): accounts only by invitation and DV_ALLOW_SIGNUP=true is
 * ignored. The first administrator of an empty instance may register only with the address in
 * DOCUVATE_BOOTSTRAP_ADMIN_EMAIL; without it nobody can self-register.
 */
export function isClosedBeta(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.DOCUVATE_CLOSED_BETA?.trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

function bootstrapAdminEmail(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const value = env.DOCUVATE_BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  return value === '' ? undefined : value;
}

/**
 * Default: invite-only after the first user exists unless DV_ALLOW_SIGNUP=true.
 * Pass the sign-up email to enforce the closed-beta bootstrap address; without it the result says
 * whether the form can be offered at all.
 */
export async function isSignupPermitted(
  pool: pg.Pool | pg.PoolClient,
  email?: string
): Promise<boolean> {
  const mode = explicitSignupFlag();
  if (mode === 'closed') {
    return false;
  }
  if (!isClosedBeta()) {
    return mode === 'open' || !(await hasAnyUser(pool));
  }
  const bootstrap = bootstrapAdminEmail();
  if (!bootstrap || (email !== undefined && email.trim().toLowerCase() !== bootstrap)) {
    return false;
  }
  return !(await hasAnyUser(pool));
}
