// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SiteContent } from '../content/types';
import { comparisonsDetailPath } from './compareData';
import type { SiteLocale } from './routes';

export type PrimaryNavKey = 'compare' | 'trust' | 'docs';

/** Documentation path without locale prefix (e.g. `/docs/api`). */
export function resolvePrimaryNavKey(path: string): PrimaryNavKey | null {
  const normalized = path.replace(/\/$/, '') || '/';
  if (/^\/docs\/(vergleiche|comparisons)(\/docuware)?$/.test(normalized)) return 'compare';
  if (normalized === '/vertrauen') return 'trust';
  if (normalized === '/prism' || normalized === '/docs' || normalized.startsWith('/docs/')) {
    return 'docs';
  }
  return null;
}

/** The menu, in the order it is shown. The marketplace, self-hosting and GitHub are in the footer. */
export function primaryNavLinks(
  locale: SiteLocale,
  nav: SiteContent['nav']
): { key: PrimaryNavKey; to: string; label: string }[] {
  return [
    { key: 'compare', to: comparisonsDetailPath(locale, 'docuware'), label: nav.compare },
    { key: 'trust', to: '/vertrauen', label: nav.trust },
    { key: 'docs', to: '/docs', label: nav.docs },
  ];
}
