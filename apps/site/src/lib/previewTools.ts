// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Pages that are built but not public yet. `VITE_PREVIEW_TOOLS=true pnpm --filter @docuvate/site build`
 * includes them; the published site is built without, so they have no address, link or sitemap entry.
 */
export const PREVIEW_TOOLS = import.meta.env.VITE_PREVIEW_TOOLS === 'true';

export const NOTICE_TOOL_PATHS = {
  de: '/werkzeuge/kuendigungsfrist',
  en: '/en/tools/notice-period',
} as const;
