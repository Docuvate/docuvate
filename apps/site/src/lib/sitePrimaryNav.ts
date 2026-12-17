// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type PrimaryNavKey = 'docs' | 'comparisons' | 'api' | 'sdks' | 'schemas';

/** Documentation path without locale prefix (e.g. `/docs/api`). */
export function resolvePrimaryNavKey(path: string): PrimaryNavKey | null {
  const normalized = path.replace(/\/$/, '') || '/';
  if (normalized === '/schemas' || normalized.startsWith('/schemas/')) return 'schemas';
  if (normalized === '/docs/api' || normalized.startsWith('/docs/api/')) return 'api';
  if (normalized === '/docs/sdks' || normalized.startsWith('/docs/sdks/')) return 'sdks';
  if (normalized.startsWith('/docs/vergleiche') || normalized.startsWith('/docs/comparisons')) {
    return 'comparisons';
  }
  if (normalized === '/docs' || normalized.startsWith('/docs/')) return 'docs';
  return null;
}
