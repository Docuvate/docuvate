// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { OBJECT_STORAGE,type ObjectStorage } from '../../../shared/domain/ports.js';
import { recordAuditEvent } from '../../../shared/infrastructure/audit/audit-log.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { AccountDeletionHooks } from '../../../shared/infrastructure/extensions/account-deletion-hooks.js';
import { deleteUserAccount } from '../../admin/application/delete-user-account.js';
import {
  assertMayLeaveInTransaction,
  assertTargetIsNotLastAdministrator,
} from '../../admin/domain/last-admin.policy.js';

/** A person removes their own account and everything that belongs to it. There is no way back. */
@Injectable()
export class DeleteOwnAccountUseCase {
  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    private readonly hooks: AccountDeletionHooks
  ) {}

  async execute(userId: string): Promise<void> {
    // Refused before an extension ends anything, such as a subscription.
    await assertTargetIsNotLastAdministrator(this.pool, userId);
    await this.hooks.before(userId);
    await deleteUserAccount(this.pool, this.storage, userId, async (client) => {
      await assertMayLeaveInTransaction(client, userId);
      await this.hooks.within(client, userId);
    });
    await recordAuditEvent(this.pool, {
      actorId: userId,
      actorKind: 'user',
      action: 'account.deleted',
      outcome: 'success',
    });
  }
}
