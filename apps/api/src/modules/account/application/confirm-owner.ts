// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

import { ForbiddenError } from '../../../shared/domain/errors.js';
import { getAuth } from '../../../shared/infrastructure/auth/better-auth.config.js';

/**
 * A signed-in browser is not enough to take all data or to delete it. People without a password
 * (single sign-on only) repeat their address instead.
 */
export async function assertConfirmed(
  pool: pg.Pool,
  userId: string,
  proof: { password?: string; email?: string },
  verify = async (hash: string, password: string): Promise<boolean> =>
    (await getAuth().$context).password.verify({ hash, password })
): Promise<void> {
  const found = await pool.query<{ email: string; password: string | null }>(
    `SELECT u.email, a.password
       FROM "user" u
       LEFT JOIN account a ON a."userId" = u.id AND a."providerId" = 'credential'
      WHERE u.id = $1`,
    [userId]
  );
  const row = found.rows.at(0);
  const ok = row?.password
    ? !!proof.password && (await verify(row.password, proof.password))
    : !!row && proof.email?.trim().toLowerCase() === row.email.toLowerCase();
  if (!ok) throw new ForbiddenError('account.errors.notConfirmed');
}
