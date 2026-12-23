// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DOCS_GUIDES } from './docsGuides';
import { withLocalePath } from './pathHash';
export type SiteLocale = 'de' | 'en';

export { prerenderRoutes, type PrerenderRoute } from './prerenderRoutes';

export function localeFromPathname(pathname: string): SiteLocale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'de';
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === '/en') return '/';
  if (pathname.startsWith('/en/')) return pathname.slice(3) || '/';
  return pathname;
}

/** Pages whose address differs between the languages, as [German, English]. */
const TRANSLATED_PATHS: readonly (readonly [string, string])[] = [
  ...DOCS_GUIDES.map((g): [string, string] => [g.de, g.en]),
  ['/docs/vergleiche/methodik', '/docs/comparisons/methodology'],
  ['/docs/vergleiche', '/docs/comparisons'],
  ['/lizenz', '/license'],
  ['/werkzeuge/kuendigungsfrist', '/tools/notice-period'],
];

/** Address of the same page in the other language, with its locale prefix. */
export function switchLocalePath(target: SiteLocale, pathname: string): string {
  const path = stripLocalePrefix(pathname).replace(/\/$/, '') || '/';
  const from = target === 'en' ? 0 : 1;
  const to = target === 'en' ? 1 : 0;
  const pair = TRANSLATED_PATHS.find((p) => path === p[from] || path.startsWith(`${p[from]}/`));
  return withLocalePath(target, pair ? pair[to] + path.slice(pair[from].length) : path);
}

export function withLocale(locale: SiteLocale, path: string): string {
  return withLocalePath(locale, path);
}
