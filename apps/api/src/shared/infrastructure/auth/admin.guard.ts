// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CanActivate, ExecutionContext, Inject, Injectable, Optional } from '@nestjs/common';
import type pg from 'pg';

import { ForbiddenError } from '../../domain/errors.js';
import { subjectIsInstanceAdministrator } from '../../domain/user-authorization-subject.js';
import { auditEventFor } from '../audit/audit-context.js';
import { recordAuditEvent } from '../audit/audit-log.js';
import { PG_POOL } from '../database/tokens.js';
import type { AuthenticatedRequest } from './auth.guard.js';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Optional() @Inject(PG_POOL) private readonly pool?: pg.Pool) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const subject = req.authSubject;
    // Administration needs a signed-in person, never an access token.
    if (req.tokenScope || !subject || !subjectIsInstanceAdministrator(subject)) {
      this.recordDenied(context);
      throw new ForbiddenError();
    }
    req.instanceWide = true;
    return true;
  }

  /** Denied attempts on administrator routes go to the audit log (fire and forget, never throws). */
  private recordDenied(context: ExecutionContext): void {
    if (!this.pool) return;
    void recordAuditEvent(this.pool, auditEventFor(context, undefined, 'denied'));
  }
}
