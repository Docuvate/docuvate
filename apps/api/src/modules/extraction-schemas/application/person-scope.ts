// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';

import { AuthExtensionHooks } from '../../../shared/infrastructure/auth/auth-extension-hooks.js';
import { InstallationMembershipService } from '../../auth/infrastructure/installation-membership.service.js';

/**
 * For work done without a request (calendar feed, reminder mails): the data scope a person reads
 * right now, or null when the account is suspended. Membership changes apply on the next run.
 */
@Injectable()
export class PersonScopeResolver {
  constructor(
    private readonly membership: InstallationMembershipService,
    private readonly hooks: AuthExtensionHooks
  ) {}

  async tenantOf(personId: string): Promise<string | null> {
    const membership = await this.membership.loadForUser(personId);
    if (membership.suspended) return null;
    const scope = await this.hooks.resolveScope(personId);
    return scope?.scopeId ?? personId;
  }
}
