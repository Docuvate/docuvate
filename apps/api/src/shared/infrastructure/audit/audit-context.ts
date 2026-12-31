// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { actorIdOf, type AuthenticatedRequest, type AuthSession } from '../auth/auth.guard.js';
import type { AuditActorKind, AuditEventInput, AuditOutcome } from './audit-log.js';
import { AUDITED_ACTION_KEY, type AuditedOptions } from './audited.decorator.js';

const TARGET_PARAMS = ['userId', 'id', 'provider', 'versionId', 'familyId', 'pluginId'] as const;

type RouteRequest = AuthenticatedRequest & { params?: Record<string, string | undefined> };

function actorKind(sessionId: string | undefined): AuditActorKind {
  if (!sessionId) return 'user';
  if (sessionId.startsWith('pat:')) return 'token';
  if (sessionId.startsWith('service:')) return 'service';
  return 'user';
}

export function auditedOptions(
  reflector: Reflector,
  context: ExecutionContext
): AuditedOptions | undefined {
  return reflector.getAllAndOverride<AuditedOptions | undefined>(AUDITED_ACTION_KEY, [
    context.getHandler(),
    context.getClass(),
  ]);
}

/** The person behind a session, for use cases that write their own audit rows. */
export function auditActor(
  session: AuthSession,
  clientAddress: string
): { actorId: string; actorKind: AuditActorKind; clientAddress: string } {
  return { actorId: actorIdOf(session), actorKind: actorKind(session.session.id), clientAddress };
}

/** Builds the audit row for the current request. Never includes bodies or query strings. */
export function auditEventFor(
  context: ExecutionContext,
  options: AuditedOptions | undefined,
  outcome: AuditOutcome
): AuditEventInput {
  const req = context.switchToHttp().getRequest<RouteRequest>();
  const user = req.authSession?.user;
  const params = req.params ?? {};
  const targetKey = TARGET_PARAMS.find((key) => typeof params[key] === 'string');
  const route = req.routeOptions.url ?? '';
  return {
    actorId: user ? (user.actorId ?? user.id) : null,
    actorKind: actorKind(req.authSession?.session.id),
    scopeId: user?.actorId ? user.id : null,
    action: options?.action ?? `${req.method} ${route}`,
    targetType: options?.targetType ?? targetKey ?? null,
    targetId: targetKey ? (params[targetKey] ?? null) : null,
    outcome,
    clientAddress: req.ip,
  };
}
