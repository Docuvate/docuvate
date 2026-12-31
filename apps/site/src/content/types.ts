// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export type FaqItem = { question: string; answer: string };

export type LandingIcon =
  'inbox' | 'scan' | 'check' | 'evidence' | 'shield' | 'cpu' | 'schema' | 'table' | 'api' | 'users';

export type LandingCard = { icon: LandingIcon; title: string; body: string };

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
  /** One question from the app, to try in the hero. */
  demo: {
    label: string;
    field: string;
    question: string;
    reason: string;
    yes: string;
    change: string;
    save: string;
    doneTitle: string;
    /** `{date}` is replaced by the day of the reminder. */
    remind: string;
    corrected: string;
    cta: string;
    again: string;
    paper: {
      from: string;
      address: string;
      title: string;
      /** What the paper says, its value and the field of the schema it fills. */
      rows: [string, string, string][];
      clauseTitle: string;
      before: string;
      clause: string;
    };
    /** What Docuvate recognises before it asks. */
    found: { sender: string; schema: [string, string]; tag: [string, string] };
  };
  /** Real app pictures with sample documents, see public/app. */
  timeline: { heading: string; lead: string; caption: string; alt: string };
  /** One order from offer to final invoice, for trades. */
  trades: {
    kicker: string;
    heading: string;
    lead: string;
    caption: string;
    alt: string;
    cta: string;
  };
  flow: {
    kicker: string;
    heading: string;
    lead: string;
    steps: { title: string; body: string }[];
    /** One invoice, followed through the three steps. */
    example: {
      from: string;
      title: string;
      rows: [string, string][];
      amount: [string, string];
      due: [string, string];
      source: string;
      ask: string;
      confirmed: string;
      month: string;
      remind: string;
    };
  };
  /** Short way to the comparison with DocuWare. */
  compare: { kicker: string; heading: string; lead: string; cta: string };
  principles: {
    kicker: string;
    heading: string;
    lead: string;
    caption: string;
    alt: string;
    cards: LandingCard[];
  };
  integrations: { kicker: string; heading: string; lead: string; items: IntegrationItem[] };
  vision: {
    kicker: string;
    heading: string;
    lead: string;
    cards: (LandingCard & { tag: string })[];
    cta: string;
  };
  editions: {
    kicker: string;
    heading: string;
    lead: string;
    beta: { title: string; tag: string; points: string[]; cta: string; secondary: string };
    trustCta: string;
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

export type DocsContent = {
  meta: { title: string; description: string };
  intro: { heading: string; lead: string };
  paths: { title: string; body: string; cta: string; href: string; kind: 'start' | 'waitlist' }[];
  flow: { heading: string; steps: { title: string; body: string }[] };
  topicsHeading: string;
  /** Points readers who host or integrate Docuvate to the technical area. */
  technicalNote: string;
  /** Label of the page list on small screens, where the sidebar is hidden. */
  pagesLabel: string;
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

export type SdkInstallSnippetLanguage = 'shell' | 'yaml';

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
  node: SdkPackageContent;
  flutter: SdkPackageContent;
};

export type SiteContent = {
  nav: {
    docs: string;
    api: string;
    sdks: string;
    comparisons: string;
    marketplace: string;
    features: string;
    compare: string;
    trust: string;
  };
  footer: {
    tagline: string;
    product: string;
    developers: string;
    assistants: string;
    legal: string;
    privacy: string;
    imprint: string;
    license: string;
    github: string;
    contactEmail: string;
    copyrightLine: string;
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
  apiPage: {
    lead: string;
    addressLabel: string;
    addressNote: string;
    authLabel: string;
    authNote: string;
    contractLabel: string;
    contractDownload: string;
    contractNote: string;
  };
  /** The embedded Storybook; `open` links to it in full size. */
  designPage: { open: string };
  sdks: SdkContent;
};
