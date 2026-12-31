// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { ForbiddenError } from '../../../shared/domain/errors.js';
import { actorIdOf, type AuthSession } from '../../../shared/infrastructure/auth/auth.guard.js';
import { getAuth } from '../../../shared/infrastructure/auth/better-auth.config.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { InvitationAcceptRateLimitService } from '../../auth/infrastructure/invitation-accept-rate-limit.service.js';
import { assertConfirmed } from './confirm-owner.js';

/** Before a step nobody else may take for a person: they repeat their password. */
@Injectable()
export class OwnerConfirmation {
  constructor(
    private readonly attempts: InvitationAcceptRateLimitService,
    @Inject(PG_POOL) private readonly pool: pg.Pool
  ) {}

  /** Only a person in a browser, never an access token or service key. Returns their id. */
  async assert(
    session: AuthSession,
    proof: { password?: string; email?: string }
  ): Promise<string> {
    if (/^(pat|service):/.test(session.session.id)) {
      throw new ForbiddenError('account.errors.sessionRequired');
    }
    const userId = actorIdOf(session);
    await this.attempts.assertAllowed(`account:${userId}`);
    const { password } = await getAuth().$context;
    await assertConfirmed(this.pool, userId, proof, (hash, given) =>
      password.verify({ hash, password: given })
    );
    return userId;
  }
}
