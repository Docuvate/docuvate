// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';
import type pg from 'pg';

export interface AccountDeletion {
  /**
   * Runs before anything is deleted: throw to refuse, or end what depends on the account (a
   * subscription, open invitations).
   */
  before?: (userId: string) => Promise<void>;
  /** Runs first inside the deleting transaction. */
  within?: (client: pg.PoolClient, userId: string) => Promise<void>;
}

/** Seam for extensions: people deleting their own account. */
@Injectable()
export class AccountDeletionHooks {
  private readonly hooks: AccountDeletion[] = [];

  add(hook: AccountDeletion): void {
    this.hooks.push(hook);
  }

  async before(userId: string): Promise<void> {
    for (const hook of this.hooks) await hook.before?.(userId);
  }

  async within(client: pg.PoolClient, userId: string): Promise<void> {
    for (const hook of this.hooks) await hook.within?.(client, userId);
  }
}
