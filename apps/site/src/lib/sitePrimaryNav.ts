// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SiteContent } from '../content/types';

export type PrimaryNavKey = 'docs';

/** Documentation path without locale prefix (e.g. `/docs/api`). */
export function resolvePrimaryNavKey(path: string): PrimaryNavKey | null {
  const normalized = path.replace(/\/$/, '') || '/';
  if (normalized === '/prism' || normalized === '/docs' || normalized.startsWith('/docs/')) {
    return 'docs';
  }
  return null;
}

/** The menu, in the order it is shown. Everything else is in the footer. */
export function primaryNavLinks(
  nav: SiteContent['nav']
): { key: PrimaryNavKey; to: string; label: string }[] {
  return [{ key: 'docs', to: '/docs', label: nav.docs }];
}
