// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { BUILTIN_LABEL_SETS, BUILTIN_SCHEMA_CATALOG } from '@docuvate/contracts';

import { getContent } from '../content';
import { getDocsExtended } from '../content/docsExtended';
import { comparePageBySlug } from './compareData';
import { localeFromPathname, stripLocalePrefix, switchLocalePath } from './routes';
import { PUBLIC_SITE_URL } from './siteUrl';

export type PageHelmet = {
  title: string;
  description: string;
  lang: 'de' | 'en';
  canonicalPath: string;
  ogImagePath: string;
  alternateDePath: string;
  alternateEnPath: string;
};

function withTrailingSlashPath(path: string): string {
  if (path === '/') return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

function alternatePaths(path: string): { de: string; en: string } {
  return { de: switchLocalePath('de', path), en: switchLocalePath('en', path) };
}

export function pageMetaForPath(pathname: string): PageHelmet {
  const locale = localeFromPathname(pathname);
  const content = getContent(locale);
  const path = stripLocalePrefix(pathname);
  const alternates = alternatePaths(pathname);
  const base = {
    lang: locale,
    canonicalPath: withTrailingSlashPath(pathname),
    ogImagePath: '/og-image.png',
    alternateDePath: alternates.de,
    alternateEnPath: alternates.en,
  };

  const docsExt = getDocsExtended(locale);

  const compareMatch = /^\/docs\/(?:vergleiche|comparisons)\/([^/]+)$/.exec(path);
  if (compareMatch) {
    const slug = compareMatch[1] ?? '';
    if (slug === 'methodik' || slug === 'methodology') {
      return {
        ...base,
        title: `${docsExt.comparisons.methodologyTitle} | Docuvate`,
        description: docsExt.comparisons.meta.description,
      };
    }
    const page = comparePageBySlug(slug);
    if (page) {
      return {
        ...base,
        title: `${page.title} | Docuvate`,
        description: page.lead,
      };
    }
  }

  if (path === '/vertrauen') {
    return {
      ...base,
      title:
        locale === 'de'
          ? 'Vertrauen: Betrieb, Backups und Sicherheit | Docuvate'
          : 'Trust: operations, backups and security | Docuvate',
      description:
        locale === 'de'
          ? 'Wo Docuvate Cloud Ihre Dokumente speichert, wie Arbeitsbereiche getrennt sind, wie oft wir sichern und Wiederherstellung testen, und wie Sie Sicherheitslücken melden.'
          : 'Where Docuvate Cloud stores your documents, how workspaces are separated, how often we back up and test restores, and how to report vulnerabilities.',
    };
  }
  if (path === '/marktplatz' || path === '/schemas' || path === '/marktplatz/labels') {
    const labelsTab = path === '/marktplatz/labels';
    return {
      ...base,
      // /schemas is the earlier address of the schema tab.
      canonicalPath: withTrailingSlashPath(
        `${locale === 'en' ? '/en' : ''}${labelsTab ? '/marktplatz/labels' : '/marktplatz'}`
      ),
      title: labelsTab
        ? locale === 'de'
          ? 'Label-Sets im Marktplatz | Docuvate'
          : 'Label sets in the marketplace | Docuvate'
        : locale === 'de'
          ? 'Marktplatz: Schemas und Label-Sets | Docuvate'
          : 'Marketplace: schemas and label sets | Docuvate',
      description:
        locale === 'de'
          ? `${BUILTIN_SCHEMA_CATALOG.length} fertige Schemas und ${BUILTIN_LABEL_SETS.length} Label-Sets für Rechnungen, Verträge, Steuer, Vermietung und mehr. In Docuvate übernehmen und anpassen.`
          : `${BUILTIN_SCHEMA_CATALOG.length} ready-made schemas and ${BUILTIN_LABEL_SETS.length} label sets for invoices, contracts, tax, rentals and more. Adopt them in Docuvate and adapt them.`,
    };
  }
  const labelMatch = /^\/labels\/([^/]+)$/.exec(path);
  const labelSet = labelMatch ? BUILTIN_LABEL_SETS.find((e) => e.id === labelMatch[1]) : undefined;
  if (labelSet) {
    return {
      ...base,
      title: `${labelSet.name}: Label-Set ${locale === 'de' ? 'mit' : 'with'} ${labelSet.labels.length} Labels | Docuvate`,
      description: labelSet.description,
    };
  }
  const schemaMatch = /^\/schemas\/([^/]+)$/.exec(path);
  const schemaEntry = schemaMatch
    ? BUILTIN_SCHEMA_CATALOG.find((e) => e.id === schemaMatch[1])
    : undefined;
  if (schemaEntry) {
    return {
      ...base,
      title: `${schemaEntry.name}: Schema ${locale === 'de' ? 'mit' : 'with'} ${schemaEntry.fields.length} ${locale === 'de' ? 'Feldern' : 'fields'} | Docuvate`,
      description: schemaEntry.description,
    };
  }

  const guidePages: Record<string, { title: string; description: string } | undefined> = {
    '/docs/benutzen': docsExt.usingDocuvate.meta,
    '/docs/using-docuvate': docsExt.usingDocuvate.meta,
    '/docs/umstieg-von-paperless': docsExt.paperlessSwitch.meta,
    '/docs/moving-from-paperless': docsExt.paperlessSwitch.meta,
    '/docs/ausblick': docsExt.outlook.meta,
    '/docs/outlook': docsExt.outlook.meta,
    '/docs/motivation': docsExt.motivation.meta,
    '/docs/architektur': docsExt.architecture.meta,
    '/docs/architecture': docsExt.architecture.meta,
    '/docs/service-schluessel': docsExt.serviceApiKeys.meta,
    '/docs/service-api-keys': docsExt.serviceApiKeys.meta,
    '/docs/backup-und-upgrade': docsExt.backupUpgrade.meta,
    '/docs/backup-and-upgrade': docsExt.backupUpgrade.meta,
    '/docs/modelle': docsExt.models.meta,
    '/docs/models': docsExt.models.meta,
    '/docs/kubernetes': docsExt.kubernetes.meta,
  };
  const guide = guidePages[path];
  if (guide) {
    return { ...base, title: guide.title, description: guide.description };
  }

  switch (path) {
    case '/':
      return {
        ...base,
        title: content.landing.meta.title,
        description: content.landing.meta.description,
      };
    case '/docs':
      return {
        ...base,
        title: content.docs.meta.title,
        description: content.docs.meta.description,
      };
    case '/docs/api':
      return {
        ...base,
        title: `${content.nav.api} | Docuvate`,
        description: content.apiPage.lead,
      };
    case '/docs/sdks':
      return {
        ...base,
        title: content.sdks.meta.title,
        description: content.sdks.meta.description,
      };
    case '/impressum':
      return {
        ...base,
        title: content.legal.imprint.title,
        description: content.legal.imprint.ddgFallback,
      };
    case '/datenschutz':
      return {
        ...base,
        title: content.legal.privacy.title,
        description: content.legal.privacy.paragraphs[0] ?? content.legal.privacy.title,
      };
    case '/lizenz':
    case '/license':
      return {
        ...base,
        title: content.legal.license.title,
        description: content.legal.license.intro[0] ?? content.legal.license.title,
        alternateDePath: '/lizenz',
        alternateEnPath: '/en/license',
      };
    default:
      return { ...base, title: 'Docuvate', description: content.landing.meta.description };
  }
}

export function absoluteCanonicalUrl(pathname: string): string {
  const meta = pageMetaForPath(pathname);
  const path = meta.canonicalPath === '/' ? '' : meta.canonicalPath.replace(/\/$/, '');
  return `${PUBLIC_SITE_URL}${path}`;
}
