// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type DocFigureKind = 'system' | 'pipeline' | 'layers';

export type DocGuideSection = {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  /** Numbered steps, shown after the paragraphs. */
  steps?: { title: string; body: string }[];
  /** Commands to copy, shown after the paragraphs. */
  code?: string;
  /** A limit or warning the reader must not miss, shown last. */
  callout?: { variant: 'info' | 'warning'; text: string };
  /** A drawn diagram shown after the paragraphs. */
  figure?: { kind: DocFigureKind; caption: string };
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

export type DocsExtendedContent = {
  nav: DocsNavGroup[];
  usingDocuvate: DocGuidePage;
  paperlessSwitch: DocGuidePage;
  outlook: DocGuidePage;
  motivation: DocGuidePage;
  architecture: DocGuidePage;
  serviceApiKeys: DocGuidePage;
  backupUpgrade: DocGuidePage;
  models: DocGuidePage;
  kubernetes: DocGuidePage;
  comparisons: {
    meta: { title: string; description: string };
    overviewTitle: string;
    overviewLead: string;
    methodologyTitle: string;
    allLink: string;
    selfHostCta: string;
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
