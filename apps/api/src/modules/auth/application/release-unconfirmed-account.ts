// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

import { requiresEmailVerification } from '../infrastructure/registration-settings.js';

/**
 * Frees an address for an invitation when someone registered it and never confirmed it. Only an
 * account that could never be used goes: unconfirmed, never signed in, no documents, no
 * administrator.
 */
export async function releaseUnconfirmedAccount(
  pool: pg.Pool | pg.PoolClient,
  email: string
): Promise<void> {
  if (!requiresEmailVerification()) return;
  await pool.query(
    `DELETE FROM "user" u
      WHERE lower(u.email) = $1 AND u."emailVerified" = false
        AND NOT EXISTS (SELECT 1 FROM session s WHERE s."userId" = u.id)
        AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.user_id = u.id)
        AND NOT EXISTS (SELECT 1 FROM installation_user_roles r
                         WHERE r.user_id = u.id AND r.role = 'installation_admin')`,
    [email.trim().toLowerCase()]
  );
}
