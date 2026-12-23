// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
} from '@docuvate/contracts';
import { DOCS_GUIDES } from './docsGuides';
import { NOTICE_TOOL_PATHS, PREVIEW_TOOLS } from './previewTools';

/** Routes rendered to static HTML; the sitemap reads the same list from the server build. */
export const prerenderRoutes = [
  '/',
  '/docs',
  ...DOCS_GUIDES.map((g) => g.de),
  '/docs/vergleiche/methodik',
  '/docs/vergleiche/paperless-ngx',
  '/docs/vergleiche/papra',
  '/docs/vergleiche/docspell',
  '/docs/vergleiche/mayan-edms',
  '/docs/vergleiche/docuware',
  '/docs/api',
  '/docs/sdks',
  '/impressum',
  '/datenschutz',
  '/lizenz',
  '/en',
  '/en/docs',
  ...DOCS_GUIDES.map((g) => `/en${g.en}`),
  '/en/docs/comparisons/methodology',
  '/en/docs/comparisons/paperless-ngx',
  '/en/docs/comparisons/papra',
  '/en/docs/comparisons/docspell',
  '/en/docs/comparisons/mayan-edms',
  '/en/docs/comparisons/docuware',
  '/en/docs/api',
  '/en/docs/sdks',
  '/en/impressum',
  '/en/datenschutz',
  '/en/license',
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
  ...(PREVIEW_TOOLS ? Object.values(NOTICE_TOOL_PATHS) : []),
];

export type PrerenderRoute = (typeof prerenderRoutes)[number];
