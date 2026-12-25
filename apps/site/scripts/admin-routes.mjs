// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** Which API operations are for administrators only. The public reference leaves them out. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The API's own list; a contract test keeps it complete.
const source = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.url)),
    '../../api/src/shared/infrastructure/auth/admin-route-audit.ts'
  ),
  'utf8'
);
const guarded = new Set(
  [...source.matchAll(/\{ method: '([A-Z]+)', path: '([^']+)' \}/g)].map(
    ([, method, path]) => `${method} ${path.replace(/:(\w+)/g, '{$1}')}`
  )
);
if (guarded.size === 0) throw new Error('No administrator routes found in admin-route-audit.ts');

export const isAdminOperation = (method, path) =>
  /^\/admin(\/|$)/.test(path) ||
  path === '/dashboard/installation-admin' ||
  guarded.has(`${method.toUpperCase()} ${path}`);
