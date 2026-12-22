// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { type INestApplication } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';

import { AdminGuard } from './admin.guard.js';
import { collectHttpRoutes, type PublicRouteEntry, publicRouteKey } from './public-route-audit.js';

/**
 * Every route that only instance administrators may call. Each must carry {@link AdminGuard}
 * (on the handler or its controller); CI fails when a route is added, removed or loses the guard,
 * so new administrative surface needs a deliberate review update. See docs/threat-model.md (G9).
 */
export const ADMIN_ROUTE_ALLOWLIST: PublicRouteEntry[] = [
  { method: 'DELETE', path: '/admin/oidc-providers/:id' },
  { method: 'DELETE', path: '/connectors/oauth/apps/:provider' },
  { method: 'GET', path: '/admin/audit-events' },
  { method: 'GET', path: '/admin/auth-sign-in' },
  { method: 'GET', path: '/admin/password-policy' },
  { method: 'GET', path: '/admin/users' },
  { method: 'GET', path: '/connectors/oauth/apps' },
  { method: 'GET', path: '/marketplace/submissions/pending' },
  { method: 'GET', path: '/ml/models/families' },
  { method: 'GET', path: '/ml/models/families/:familyId/versions' },
  { method: 'GET', path: '/ml/retrain/jobs' },
  { method: 'GET', path: '/settings/ml-pipeline' },
  { method: 'PATCH', path: '/admin/users/:userId/feature-flags' },
  { method: 'PATCH', path: '/admin/users/:userId/role' },
  { method: 'PATCH', path: '/ml/models/versions/:versionId/lifecycle' },
  { method: 'POST', path: '/admin/oidc-providers' },
  { method: 'POST', path: '/admin/users' },
  { method: 'POST', path: '/admin/users/:userId/ban' },
  { method: 'POST', path: '/admin/users/:userId/resend-invitation' },
  { method: 'POST', path: '/admin/users/:userId/revoke-invitation' },
  { method: 'POST', path: '/admin/users/:userId/revoke-sessions' },
  { method: 'POST', path: '/admin/users/:userId/unban' },
  { method: 'POST', path: '/marketplace/submissions/:id/review' },
  { method: 'POST', path: '/ml/retrain' },
  { method: 'POST', path: '/settings/ml-pipeline/profiles' },
  { method: 'POST', path: '/settings/ml-pipeline/profiles/:revision/validate' },
  { method: 'PUT', path: '/admin/oidc-providers/:id' },
  { method: 'PUT', path: '/admin/password-policy' },
  { method: 'PUT', path: '/connectors/oauth/apps/:provider' },
  { method: 'PUT', path: '/settings/ml-pipeline/active' },
  { method: 'PUT', path: '/settings/ml-pipeline/candidate' },
];

function guardsOf(target: object): unknown[] {
  const value: unknown = Reflect.getMetadata(GUARDS_METADATA, target);
  return Array.isArray(value) ? value : [];
}

/** Compared by name: contract tests load the compiled app, whose class is a different object. */
export function hasAdminGuard(handler: object, controllerClass: object): boolean {
  return [...guardsOf(handler), ...guardsOf(controllerClass)].some(
    (guard) =>
      guard === AdminGuard || (typeof guard === 'function' && guard.name === AdminGuard.name)
  );
}

export function collectAdminHttpRoutes(app: INestApplication): PublicRouteEntry[] {
  return collectHttpRoutes(app, hasAdminGuard);
}

/** Routes under /admin every signed-in user may call (they only report the viewer's own access). */
const ADMIN_PATH_OPEN_TO_MEMBERS = new Set(['GET /admin/access']);

/** Routes under /admin that do not carry AdminGuard and are not listed above: always a defect. */
export function unguardedAdminPathRoutes(app: INestApplication): PublicRouteEntry[] {
  const all = collectHttpRoutes(app, () => true);
  const guarded = new Set(collectAdminHttpRoutes(app).map(publicRouteKey));
  return all.filter(
    (r) =>
      /^\/admin(\/|$)/.test(r.path) &&
      !guarded.has(publicRouteKey(r)) &&
      !ADMIN_PATH_OPEN_TO_MEMBERS.has(publicRouteKey(r))
  );
}
