// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

import { recordAuditEvent } from '../../../shared/infrastructure/audit/audit-log.js';
import { legalLinks } from './registration-settings.js';

/** Keeps who agreed to which documents, and when, in the append-only audit log. */
export async function recordConsent(pool: pg.Pool | pg.PoolClient, userId: string): Promise<void> {
  const { termsUrl, privacyUrl } = legalLinks();
  for (const [action, url] of [
    ['auth.terms-accepted', termsUrl],
    ['auth.privacy-accepted', privacyUrl],
  ] as const) {
    if (!url) continue;
    await recordAuditEvent(pool, {
      actorId: userId,
      actorKind: 'user',
      action,
      targetType: 'url',
      targetId: url,
      outcome: 'success',
    });
  }
}
