// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { docsAreaOf } from './docsGuides';

export type PrimaryNavKey = 'docs' | 'technical' | 'marketplace';

/** Documentation path without locale prefix (e.g. `/docs/api`). */
export function resolvePrimaryNavKey(path: string): PrimaryNavKey | null {
  const normalized = path.replace(/\/$/, '') || '/';
  if (/^\/(marktplatz|schemas|labels|automationen)(\/|$)/.test(normalized)) return 'marketplace';
  if (normalized === '/docs' || normalized.startsWith('/docs/')) {
    return docsAreaOf(normalized) === 'technical' ? 'technical' : 'docs';
  }
  if (normalized === '/prism') return 'technical';
  return null;
}
