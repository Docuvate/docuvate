// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import compareDe from '../generated/compare.de.json';
import compareEn from '../generated/compare.en.json';
import type { SiteLocale } from './routes';

export type CompareSource = { id: string; label: string; url: string };

export type CompareCell = { text: string; sources: string };
export type CompareRow = {
  id: string;
  criterion: string;
  docuvate: CompareCell;
  other: CompareCell;
};

/** One line of the short comparison above the criteria. */
export type CompareHighlight = { topic: string; docuvate: CompareCell; other: CompareCell };

export type ComparePageData = {
  slug: string;
  competitorName: string;
  title: string;
  lead: string;
  audience: string;
  rows: CompareRow[];
  competitorStrengths: string[];
  docuvateStrengths: string[];
  chooseThem: string;
  chooseUs: string;
  migration: string;
  meta?: { title: string; description: string };
  /** Date of this page when it differs from the data set. */
  stand?: string;
  /** `waitlist` leads to the cloud first, otherwise to self-hosting. */
  cta?: 'waitlist';
  highlights?: CompareHighlight[];
};

export type CompareDataset = {
  stand: string;
  legend: string;
  rubric: { id: string; title: string; description: string }[];
  sources: Record<string, CompareSource>;
  competitors: { slug: string; name: string }[];
  pages: ComparePageData[];
};

const datasets: Record<SiteLocale, CompareDataset> = {
  de: compareDe as CompareDataset,
  en: compareEn as CompareDataset,
};

export function compareDataset(locale: SiteLocale): CompareDataset {
  return datasets[locale];
}

export function comparePageBySlug(locale: SiteLocale, slug: string): ComparePageData | undefined {
  return datasets[locale].pages.find((p) => p.slug === slug);
}

export function compareSourceById(id: string): CompareSource | undefined {
  return datasets.de.sources[id];
}

export function comparisonsRootPath(locale: SiteLocale): string {
  return locale === 'de' ? '/docs/vergleiche' : '/docs/comparisons';
}

export function comparisonsDetailPath(locale: SiteLocale, slug: string): string {
  return `${comparisonsRootPath(locale)}/${slug}`;
}

/** Methodology hub (replaces the former matrix overview page). */
export function comparisonsHubPath(locale: SiteLocale): string {
  return locale === 'de' ? '/docs/vergleiche/methodik' : '/docs/comparisons/methodology';
}
