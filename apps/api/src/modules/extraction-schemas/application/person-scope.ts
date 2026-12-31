// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';

import {
  AuthExtensionHooks,
  type SessionScope,
} from '../../../shared/infrastructure/auth/auth-extension-hooks.js';
import {
  runWithDatabaseSession,
  tenantSession,
} from '../../../shared/infrastructure/database/request-database-session.js';
import { withWrites } from '../../../shared/infrastructure/tenant-context.js';
import { InstallationMembershipService } from '../../auth/infrastructure/installation-membership.service.js';

/**
 * For work done without a request (calendar feed, reminder mails, automations): the data scope a
 * person works on right now, or null when the account is suspended. Membership and rights apply as
 * they are at that moment.
 */
@Injectable()
export class PersonScopeResolver {
  constructor(
    private readonly membership: InstallationMembershipService,
    private readonly hooks: AuthExtensionHooks
  ) {}

  async tenantOf(personId: string): Promise<string | null> {
    return (await this.scopeOf(personId))?.scopeId ?? null;
  }

  /** Runs `run` with the data scope and the rights of this person; null when they may do nothing. */
  async runAs<T>(
    personId: string,
    options: { writes: boolean },
    run: (tenantId: string) => Promise<T>
  ): Promise<T | null> {
    const scope = await this.scopeOf(personId);
    if (!scope) return null;
    const session = scope.database
      ? withWrites(scope.database, options.writes)
      : tenantSession(scope.scopeId);
    return runWithDatabaseSession(session, () => run(scope.scopeId));
  }

  private async scopeOf(personId: string): Promise<SessionScope | null> {
    const membership = await this.membership.loadForUser(personId);
    if (membership.suspended) return null;
    return (await this.hooks.resolveScope(personId)) ?? { scopeId: personId, role: 'owner' };
  }
}
