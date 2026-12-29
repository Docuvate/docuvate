// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SiteContent } from '../content/types';
import { DOCS_GUIDES } from './docsGuides';

export type PrimaryNavKey = 'features' | 'marketplace' | 'selfHosting' | 'docs';

/** Documentation path without locale prefix (e.g. `/docs/api`). */
export function resolvePrimaryNavKey(path: string): PrimaryNavKey | null {
  const normalized = path.replace(/\/$/, '') || '/';
  if (normalized === '/funktionen') return 'features';
  if (/^\/(marktplatz|schemas|labels|automationen)(\/|$)/.test(normalized)) return 'marketplace';
  if (
    DOCS_GUIDES.some((g) => g.area === 'technical' && (g.de === normalized || g.en === normalized))
  ) {
    return 'selfHosting';
  }
  if (normalized === '/prism' || normalized === '/docs' || normalized.startsWith('/docs/')) {
    return 'docs';
  }
  return null;
}

/** The menu, in the order it is shown. The comparison, trust and GitHub are in the footer. */
export function primaryNavLinks(
  nav: SiteContent['nav']
): { key: PrimaryNavKey; to: string; label: string }[] {
  return [
    { key: 'features', to: '/funktionen', label: nav.features },
    { key: 'marketplace', to: '/marktplatz', label: nav.marketplace },
    { key: 'selfHosting', to: '/docs/self-hosting', label: 'Self-Hosting' },
    { key: 'docs', to: '/docs', label: nav.docs },
  ];
}
