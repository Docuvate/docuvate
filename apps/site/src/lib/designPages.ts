// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import catalog from '@docuvate/storybook/catalog.json';
import type { DocsNavGroup } from '../content/docs-extended/types';

/** The pages of the design area, at the same address in both languages. */
export const DESIGN_PAGES = catalog.flatMap((group) =>
  group.pages.map((page) => ({
    ...page,
    path: page.slug === 'introduction' ? '/docs/design' : `/docs/design/${page.slug}`,
  }))
);

export type DesignPage = (typeof DESIGN_PAGES)[number];

/** Page of the design area at an address without locale prefix. */
export function designPageAt(path: string): DesignPage | undefined {
  const here = path.replace(/\/$/, '');
  return DESIGN_PAGES.find((page) => page.path === here);
}

export function designNav(locale: 'de' | 'en'): DocsNavGroup[] {
  return catalog.map((group) => ({
    title: group[locale],
    items: DESIGN_PAGES.filter((page) => group.pages.some((p) => p.id === page.id)).map((page) => ({
      path: page.path,
      label: page[locale].title,
    })),
  }));
}
