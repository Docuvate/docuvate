// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

import {
  type AuditActorKind,
  recordAuditEvent,
} from '../../../shared/infrastructure/audit/audit-log.js';

/** Who deletes: the signed-in person, a token or a service; `system` for an automation. */
export interface DeletedBy {
  actorId: string | null;
  actorKind: AuditActorKind;
  clientAddress?: string | null;
}

/** One audit row per deleted document, whichever way it was deleted. */
export async function recordDocumentDeletions(
  pool: pg.Pool,
  ownerId: string,
  documentIds: string[],
  by: DeletedBy
): Promise<void> {
  for (const targetId of documentIds) {
    await recordAuditEvent(pool, {
      ...by,
      // Set when somebody works on documents that are not their own, as in the request audit.
      scopeId: by.actorId === ownerId ? null : ownerId,
      action: 'document.delete',
      targetType: 'document',
      targetId,
      outcome: 'success',
    });
  }
}
