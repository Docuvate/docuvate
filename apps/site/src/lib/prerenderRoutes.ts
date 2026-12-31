// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
} from '@docuvate/contracts';
import { DESIGN_PAGES } from './designPages';
import { DOCS_GUIDES } from './docsGuides';

/** Routes rendered to static HTML; the sitemap reads the same list from the server build. */
export const prerenderRoutes = [
  '/',
  '/docs',
  ...DOCS_GUIDES.map((g) => g.de),
  '/docs/vergleiche',
  '/docs/vergleiche/methodik',
  '/docs/vergleiche/paperless-ngx',
  '/docs/vergleiche/papra',
  '/docs/vergleiche/docspell',
  '/docs/vergleiche/mayan-edms',
  '/docs/vergleiche/docuware',
  '/docs/api',
  ...DESIGN_PAGES.map((p) => p.path),
  '/docs/sdks',
  '/impressum',
  '/datenschutz',
  '/lizenz',
  '/en',
  '/en/docs',
  ...DOCS_GUIDES.map((g) => `/en${g.en}`),
  '/en/docs/comparisons',
  '/en/docs/comparisons/methodology',
  '/en/docs/comparisons/paperless-ngx',
  '/en/docs/comparisons/papra',
  '/en/docs/comparisons/docspell',
  '/en/docs/comparisons/mayan-edms',
  '/en/docs/comparisons/docuware',
  '/en/docs/api',
  ...DESIGN_PAGES.map((p) => `/en${p.path}`),
  '/en/docs/sdks',
  '/en/impressum',
  '/en/datenschutz',
  '/en/license',
  ...[
    '/preise',
    '/agb',
    '/auftragsverarbeitung',
  ].flatMap((p) => [p, `/en${p}`]),
  '/prism',
  '/en/prism',
  '/funktionen',
  '/en/funktionen',
  '/vertrauen',
  '/en/vertrauen',
  '/marktplatz',
  '/en/marktplatz',
  '/marktplatz/labels',
  '/en/marktplatz/labels',
  '/marktplatz/automationen',
  '/en/marktplatz/automationen',
  ...AUTOMATION_TEMPLATES.flatMap((e) => [`/automationen/${e.id}`, `/en/automationen/${e.id}`]),
  '/schemas',
  '/en/schemas',
  ...BUILTIN_SCHEMA_CATALOG.flatMap((e) => [`/schemas/${e.id}`, `/en/schemas/${e.id}`]),
  ...BUILTIN_LABEL_SETS.flatMap((e) => [`/labels/${e.id}`, `/en/labels/${e.id}`]),
];

export type PrerenderRoute = (typeof prerenderRoutes)[number];
