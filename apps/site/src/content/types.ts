// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type FaqItem = { question: string; answer: string };

export type LandingIcon =
  'inbox' | 'scan' | 'check' | 'evidence' | 'shield' | 'cpu' | 'schema' | 'table' | 'api' | 'users';

export type LandingCard = { icon: LandingIcon; title: string; body: string };

export type LandingField = { label: string; value: string; state: 'confirmed' | 'review' };

export type IntegrationItem = { id: string; name: string; description: string };

export type LandingContent = {
  meta: { title: string; description: string };
  hero: {
    badge: string;
    titleLine1: string;
    titleAccent: string;
    lead: string;
    primaryCta: string;
    secondaryCta: string;
    signIn: string;
    facts: string[];
  };
  demo: {
    caption: string;
    docTitle: string;
    docLines: string[];
    panelTitle: string;
    schema: string;
    fields: LandingField[];
    evidence: string;
    confirmed: string;
    review: string;
  };
  flow: { kicker: string; heading: string; lead: string; steps: LandingCard[] };
  principles: { kicker: string; heading: string; lead: string; cards: LandingCard[] };
  integrations: { kicker: string; heading: string; lead: string; items: IntegrationItem[] };
  editions: {
    kicker: string;
    heading: string;
    lead: string;
    beta: { title: string; tag: string; points: string[]; cta: string };
    community: { title: string; tag: string; points: string[]; cta: string; secondary: string };
  };
  faq: { heading: string; items: FaqItem[] };
  beta: {
    heading: string;
    body: string;
    signInPrompt: string;
    signIn: string;
    form: {
      email: string;
      name: string;
      kindLegend: string;
      kindPrivate: string;
      kindCompany: string;
      company: string;
      volume: string;
      volumeOptions: { value: string; label: string }[];
      useCase: string;
      useCasePlaceholder: string;
      consentBefore: string;
      consentLink: string;
      consentAfter: string;
      submit: string;
      sending: string;
      done: string;
      error: string;
      tooMany: string;
      confirmed: string;
      removed: string;
      invalid: string;
    };
  };
};

export type DocsConceptIcon = 'file' | 'schema' | 'review' | 'tag' | 'folder' | 'plug';

export type DocsContent = {
  meta: { title: string; description: string };
  intro: { heading: string; lead: string };
  paths: { title: string; body: string; cta: string; href: string; kind: 'cloud' | 'self' }[];
  quickstart: {
    heading: string;
    lead: string;
    steps: { title: string; body: string; code?: string }[];
  };
  concepts: {
    heading: string;
    lead: string;
    items: { title: string; body: string; icon: DocsConceptIcon }[];
  };
  topicsHeading: string;
  selfHosting: {
    heading: string;
    intro: string;
    envGroups: { title: string; vars: { name: string; description: string }[] }[];
  };
};

export type SdkExample = {
  title: string;
  code: string;
  language: 'typescript' | 'dart';
};

export type SdkOverviewRow = {
  sdk: string;
  packageName: string;
  sectionId: string;
  sectionLabel: string;
  preview: boolean;
};

export type SdkInstallSnippetLanguage = 'typescript' | 'dart' | 'yaml';

export type SdkPackageContent = {
  id: string;
  heading: string;
  preview: boolean;
  previewNote: string;
  installHeading: string;
  installBody: string;
  installSnippet: string;
  installSnippetLanguage: SdkInstallSnippetLanguage;
  auth: string;
  examples: SdkExample[];
};

export type SdkContent = {
  meta: { title: string; description: string };
  pageLead: string;
  previewBadge: string;
  overviewTable: {
    headings: { sdk: string; package: string; status: string; section: string };
    rows: SdkOverviewRow[];
  };
  introLead: string;
  introRuntimeSpec: string;
  introCodegenNote: string;
  serviceCredentials: { heading: string; body: string; steps: string[] };
  copyCode: string;
  copiedCode: string;
  node: SdkPackageContent;
  flutter: SdkPackageContent;
};

export type SiteContent = {
  nav: {
    docs: string;
    api: string;
    sdks: string;
    github: string;
    comparisons: string;
    marketplace: string;
    editions: string;
  };
  footer: {
    tagline: string;
    product: string;
    developers: string;
    comparisons: string;
    project: string;
    legal: string;
    privacy: string;
    imprint: string;
    license: string;
    github: string;
    contactEmail: string;
    copyrightLine: string;
    openApiJson: string;
  };
  legal: {
    emptyValue: string;
    imprint: {
      title: string;
      ddgFallback: string;
      emailLabel: string;
    };
    privacy: {
      title: string;
      contactLabel: string;
      controllerLabel: string;
      paragraphs: string[];
    };
    license: {
      title: string;
      intro: string[];
      faqHeading: string;
      faq: FaqItem[];
      repoLinkLabel: string;
      commercialLabel: string;
      commercialUrl: string;
    };
  };
  landing: LandingContent;
  docs: DocsContent;
  apiPage: { lead: string };
  sdks: SdkContent;
};
