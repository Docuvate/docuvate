// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  Inject,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type pg from 'pg';
import { catchError, from, mergeMap, type Observable, throwError } from 'rxjs';

import { ForbiddenError } from '../../domain/errors.js';
import { hasAdminGuard } from '../auth/admin-route-audit.js';
import { PG_POOL } from '../database/tokens.js';
import { auditedOptions, auditEventFor } from './audit-context.js';
import { recordAuditEvent } from './audit-log.js';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isForbidden(error: unknown): boolean {
  if (error instanceof ForbiddenError) return true;
  return error instanceof HttpException && [401, 403].includes(error.getStatus());
}

/**
 * Audits changes made through administrator routes and every route marked {@link Audited}.
 * Reads on administrator routes are not recorded; denied attempts are recorded by AdminGuard.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    @Inject(PG_POOL) private readonly pool: pg.Pool
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const options = auditedOptions(this.reflector, context);
    const method = context.switchToHttp().getRequest<{ method: string }>().method.toUpperCase();
    const admin = hasAdminGuard(context.getHandler(), context.getClass());
    if (!options && !(admin && !READ_METHODS.has(method))) return next.handle();

    return next.handle().pipe(
      mergeMap((value: unknown) =>
        from(
          recordAuditEvent(this.pool, auditEventFor(context, options, 'success')).then(() => value)
        )
      ),
      catchError((error: unknown) =>
        from(
          recordAuditEvent(
            this.pool,
            auditEventFor(context, options, isForbidden(error) ? 'denied' : 'failed')
          )
        ).pipe(mergeMap(() => throwError(() => error)))
      )
    );
  }
}
