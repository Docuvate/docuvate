// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

/** How an account can be signed in to. */
interface SignInProtection {
  hasPassword: boolean;
  twoFactor: boolean;
  passkeys: number;
  recoveryCodes: number;
  /** The operator requires a passkey or a second factor from everybody. */
  required: boolean;
  /** A password alone is not enough: this person has to add a passkey or a second factor first. */
  setupRequired: boolean;
}

/** Off unless the operator makes a passkey or a second factor mandatory. */
export function requiresSecondFactor(env: NodeJS.ProcessEnv = process.env): boolean {
  return ['true', '1', 'yes'].includes(
    env['DOCUVATE_REQUIRE_SECOND_FACTOR']?.trim().toLowerCase() ?? ''
  );
}

/** SQL condition on a row `u` of "user": it has a password and nothing besides it. */
export const PASSWORD_ONLY_SQL = `(
  u."twoFactorEnabled" = false
  AND EXISTS (SELECT 1 FROM account a WHERE a."userId" = u.id AND a.password IS NOT NULL)
  AND NOT EXISTS (SELECT 1 FROM passkey p WHERE p."userId" = u.id)
)`;

export async function loadSignInProtection(
  pool: pg.Pool,
  userId: string
): Promise<SignInProtection> {
  const found = await pool.query<{
    has_password: boolean;
    two_factor: boolean;
    passkeys: number;
    recovery_codes: number;
    password_only: boolean;
  }>(
    `SELECT u."twoFactorEnabled" AS two_factor,
            EXISTS (SELECT 1 FROM account a WHERE a."userId" = u.id AND a.password IS NOT NULL) AS has_password,
            (SELECT count(*)::int FROM passkey p WHERE p."userId" = u.id) AS passkeys,
            (SELECT count(*)::int FROM recovery_codes r WHERE r.user_id = u.id) AS recovery_codes,
            ${PASSWORD_ONLY_SQL} AS password_only
       FROM "user" u WHERE u.id = $1`,
    [userId]
  );
  const row = found.rows.at(0);
  return {
    hasPassword: row?.has_password ?? false,
    twoFactor: row?.two_factor ?? false,
    passkeys: row?.passkeys ?? 0,
    recoveryCodes: row?.recovery_codes ?? 0,
    required: requiresSecondFactor(),
    setupRequired: requiresSecondFactor() && (row?.password_only ?? false),
  };
}
