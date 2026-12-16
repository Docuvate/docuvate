// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AsyncLocalStorage } from 'node:async_hooks';

import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * The tenant a unit of work runs for, for outbound calls that must be attributed to a tenant
 * (fair-use limits in shared gateways, logs). It is not an authorization source: access checks
 * keep using the session and repository scoping.
 */
const storage = new AsyncLocalStorage<string>();

export function runWithTenant<T>(tenantId: string, run: () => T): T {
  return storage.run(tenantId, run);
}

export function currentTenant(): string | undefined {
  return storage.getStore();
}

/** Subscribes to `source` inside the tenant context, so every callback it runs sees the tenant. */
export function observeInTenant<T>(tenantId: string, source: () => Observable<T>): Observable<T> {
  return new Observable<T>((subscriber) =>
    runWithTenant(tenantId, () => {
      const subscription = source().subscribe(subscriber);
      return () => {
        subscription.unsubscribe();
      };
    })
  );
}

/** Tenant of a request after the auth guard has run, if it is authenticated. */
export function tenantOfRequest(req: {
  authSession?: { user?: { id?: string } };
  authSubject?: { tenantId?: string };
}): string | undefined {
  return req.authSession?.user?.id ?? req.authSubject?.tenantId;
}

/** Runs each authenticated request inside its tenant context (after the auth guard). */
@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const tenantId = tenantOfRequest(
      context
        .switchToHttp()
        .getRequest<{ authSession?: { user?: { id?: string } }; authSubject?: { tenantId?: string } }>()
    );
    return tenantId ? observeInTenant(tenantId, () => next.handle()) : next.handle();
  }
}
