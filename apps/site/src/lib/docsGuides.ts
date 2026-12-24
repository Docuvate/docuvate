// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/**
 * Every written docs page with its German and English address. Routes, page titles, prerendering
 * and the language switch all read this list.
 *
 * The docs have three areas: `cloud` explains concepts and everyday use, `technical` covers
 * self-hosting and development, `design` is the Storybook. Each page belongs to exactly one.
 */
export type DocsArea = 'cloud' | 'technical' | 'design';

export const DOCS_GUIDES = [
  { key: 'gettingStarted', area: 'cloud', de: '/docs/erste-schritte', en: '/docs/getting-started' },
  { key: 'concepts', area: 'cloud', de: '/docs/konzepte', en: '/docs/concepts' },
  { key: 'motivation', area: 'cloud', de: '/docs/motivation', en: '/docs/motivation' },
  { key: 'importing', area: 'cloud', de: '/docs/importieren', en: '/docs/importing' },
  { key: 'organizing', area: 'cloud', de: '/docs/ordnen', en: '/docs/organizing' },
  { key: 'reviewing', area: 'cloud', de: '/docs/aufgaben', en: '/docs/tasks' },
  { key: 'deadlines', area: 'cloud', de: '/docs/fristen', en: '/docs/deadlines' },
  { key: 'cases', area: 'cloud', de: '/docs/vorgaenge', en: '/docs/cases' },
  { key: 'data', area: 'cloud', de: '/docs/daten', en: '/docs/data' },
  { key: 'automations', area: 'cloud', de: '/docs/automationen', en: '/docs/automations' },
  { key: 'account', area: 'cloud', de: '/docs/konto', en: '/docs/account' },
  { key: 'outlook', area: 'cloud', de: '/docs/ausblick', en: '/docs/outlook' },
  { key: 'selfHosting', area: 'technical', de: '/docs/self-hosting', en: '/docs/self-hosting' },
  { key: 'configuration', area: 'technical', de: '/docs/konfiguration', en: '/docs/configuration' },
  {
    key: 'paperlessSwitch',
    area: 'technical',
    de: '/docs/umstieg-von-paperless',
    en: '/docs/moving-from-paperless',
  },
  {
    key: 'backupUpgrade',
    area: 'technical',
    de: '/docs/backup-und-upgrade',
    en: '/docs/backup-and-upgrade',
  },
  { key: 'models', area: 'technical', de: '/docs/modelle', en: '/docs/models' },
  { key: 'kubernetes', area: 'technical', de: '/docs/kubernetes', en: '/docs/kubernetes' },
  { key: 'architecture', area: 'technical', de: '/docs/architektur', en: '/docs/architecture' },
  {
    key: 'serviceApiKeys',
    area: 'technical',
    de: '/docs/service-schluessel',
    en: '/docs/service-api-keys',
  },
] as const satisfies readonly { key: string; area: DocsArea; de: string; en: string }[];

export type DocsGuideKey = (typeof DOCS_GUIDES)[number]['key'];

/** Area of a docs address without locale prefix; the comparison pages count as cloud docs. */
export function docsAreaOf(path: string): DocsArea {
  const p = path.replace(/\/$/, '');
  if (/^\/docs\/design(\/|$)/.test(p)) return 'design';
  if (/^\/docs\/(api|sdks)(\/|$)/.test(p)) return 'technical';
  return DOCS_GUIDES.find((g) => g.de === p || g.en === p)?.area ?? 'cloud';
}
