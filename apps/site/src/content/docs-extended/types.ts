// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DOCS_GUIDES, DocsArea, DocsGuideKey } from '../../lib/docsGuides';

export type DocFigureKind = 'system' | 'pipeline' | 'layers';

export type DocGuideSection = {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  /** Numbered steps, shown after the paragraphs. */
  steps?: { title: string; body: string; code?: string }[];
  /** Commands to copy, shown after the paragraphs. */
  code?: string;
  /** Environment variables, shown as a table. */
  vars?: { name: string; description: string }[];
  /** Shows a card for every page of the same docs area. */
  cards?: boolean;
  /** A limit or warning the reader must not miss, shown last. */
  callout?: { variant: 'info' | 'warning'; text: string };
  /** A drawn diagram shown after the paragraphs. */
  figure?: { kind: DocFigureKind; caption: string };
  /** A real picture of the app from public/app, shown after the paragraphs. */
  shot?: { name: string; height: number; phoneHeight?: number; caption: string; alt: string };
};

export type DocGuidePage = {
  meta: { title: string; description: string };
  title: string;
  lead: string;
  sections: DocGuideSection[];
  ownerPlaceholder?: { heading: string; body: string };
};

export type DocsNavLink = { path: string; label: string };

export type DocsNavGroup = { title: string; items: DocsNavLink[] };

export type DocsAreaNav = { label: string; home: string; groups: DocsNavGroup[] };

type GuidesOf<A extends DocsArea> = Record<
  Extract<(typeof DOCS_GUIDES)[number], { area: A }>['key'],
  DocGuidePage
>;

export type CloudGuides = GuidesOf<'cloud'>;

export type DocsExtendedContent = Record<DocsGuideKey, DocGuidePage> & {
  areas: Record<DocsArea, DocsAreaNav>;
  comparisons: {
    meta: { title: string; description: string };
    overviewTitle: string;
    overviewLead: string;
    methodologyTitle: string;
    allLink: string;
    selfHostCta: string;
    waitlistCta: string;
    waitlistHeading: string;
    waitlistBody: string;
    testCtaHeading: string;
    testCtaBody: string;
    correctionNote: string;
    competitorStrengthsTitle: (name: string) => string;
    docuvateStrengthsTitle: string;
    whenToChooseTitle: string;
    migrationTitle: string;
    chooseThemLabel: (name: string) => string;
    chooseUsLabel: string;
    standLabel: string;
  };
};
