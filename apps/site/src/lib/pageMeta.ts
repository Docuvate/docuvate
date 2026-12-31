// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  localizeAutomation,
  localizeLabelSet,
  localizeSchema,
} from '@docuvate/contracts';

import { getContent } from '../content';
import { cloudOffer, DECLARATION_PATHS, LEGAL_TEXTS } from '../content/cloudOffer';
import { getDocsExtended } from '../content/docsExtended';
import { prismDe } from '../content/prism/de';
import { prismEn } from '../content/prism/en';
import { comparePageBySlug } from './compareData';
import { designPageAt } from './designPages';
import { DOCS_GUIDES } from './docsGuides';
import { localeFromPathname, stripLocalePrefix, switchLocalePath } from './routes';

/** What the picture of a shared link shows. */
export type SocialCard = { eyebrow: string; heading: string; text: string; chips: string[] };

type PageText = {
  title: string;
  description: string;
  lang: 'de' | 'en';
  canonicalPath: string;
};

export type PageHelmet = PageText & {
  alternateDePath: string;
  alternateEnPath: string;
  card: SocialCard;
  /** The pages above this one, outermost first. */
  parents: { name: string; path: string }[];
};

function withTrailingSlashPath(path: string): string {
  if (path === '/') return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

/** The shipped marketplace entry at an address, in the language of the page. */
function shippedEntry(path: string, locale: 'de' | 'en') {
  const [, kind, id] = path.split('/');
  const schema = kind === 'schemas' && BUILTIN_SCHEMA_CATALOG.find((e) => e.id === id);
  const labelSet = kind === 'labels' && BUILTIN_LABEL_SETS.find((e) => e.id === id);
  const automation = kind === 'automationen' && AUTOMATION_TEMPLATES.find((e) => e.id === id);
  return {
    schema: schema ? localizeSchema(schema, locale) : undefined,
    labelSet: labelSet ? localizeLabelSet(labelSet, locale) : undefined,
    automation: automation ? localizeAutomation(automation, locale) : undefined,
  };
}

/** Names of the example contents of a marketplace entry, shown on its card. */
function cardChips(path: string, locale: 'de' | 'en'): string[] {
  const { schema, labelSet } = shippedEntry(path, locale);
  return schema?.fields.map((f) => f.label) ?? labelSet?.labels.map((l) => l.name) ?? [];
}

export function pageMetaForPath(address: string): PageHelmet {
  const pathname = address.replace(/(.)\/$/, '$1');
  const page = pageTextForPath(pathname);
  const path = stripLocalePrefix(pathname);
  const nav = getContent(page.lang).nav;
  const isDocs = path.startsWith('/docs/') || path === '/prism';
  const isEntry = /^\/(schemas|labels|automationen)\/./.test(path);

  // "Vertrag: Schema mit 10 Feldern | Docuvate" → "Vertrag" with "Schema mit 10 Feldern" above it.
  const plain = page.title.replace(/ \| Docuvate.*$/, '').replace(/^Docuvate: /, '');
  const [name = plain, kind = ''] = isEntry ? plain.split(': ') : [plain];
  const parent = isDocs
    ? { name: nav.docs, path: '/docs' }
    : isEntry || path.startsWith('/marktplatz/')
      ? { name: nav.marketplace, path: '/marktplatz' }
      : undefined;
  const local = (p: string) =>
    withTrailingSlashPath(page.lang === 'en' ? (p === '/' ? '/en' : `/en${p}`) : p);

  return {
    ...page,
    alternateDePath: withTrailingSlashPath(switchLocalePath('de', page.canonicalPath)),
    alternateEnPath: withTrailingSlashPath(switchLocalePath('en', page.canonicalPath)),
    card: {
      eyebrow: kind || (isDocs ? nav.docs : ''),
      heading: name.charAt(0).toUpperCase() + name.slice(1),
      text: /^.*?[.?!](?=\s|$)/.exec(page.description)?.[0] ?? page.description,
      chips: cardChips(path, page.lang),
    },
    parents: [
      { name: 'Docuvate', path: local('/') },
      ...(parent ? [{ name: parent.name, path: local(parent.path) }] : []),
    ],
  };
}

function pageTextForPath(pathname: string): PageText {
  const locale = localeFromPathname(pathname);
  const content = getContent(locale);
  const path = stripLocalePrefix(pathname);
  const base = {
    lang: locale,
    canonicalPath: withTrailingSlashPath(pathname),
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
    const page = comparePageBySlug(locale, slug);
    if (page) {
      if (page.meta) return { ...base, ...page.meta };
      return {
        ...base,
        title: `${page.title} | Docuvate`,
        description:
          locale === 'de'
            ? `${page.title.replace(' vs. ', ' und ')} im Vergleich: worin sie sich unterscheiden und was zu Ihnen passt.`
            : `${page.title.replace(' vs. ', ' and ')} compared: how they differ and which one suits you.`,
      };
    }
  }

  if (path === '/prism') {
    return { ...base, ...(locale === 'de' ? prismDe : prismEn).meta };
  }
  if (path === '/funktionen') {
    return {
      ...base,
      title: locale === 'de' ? 'Funktionen | Docuvate' : 'Features | Docuvate',
      description:
        locale === 'de'
          ? 'Was Docuvate kann: Rechnungen und Verträge lesen, an Fristen erinnern, alles wiederfinden, Automationen. Und was es noch nicht gibt.'
          : 'What Docuvate does: reads invoices and contracts, reminds you of deadlines, finds everything again, automations. And what is still missing.',
    };
  }
  if (path === '/vertrauen') {
    return {
      ...base,
      title:
        locale === 'de' ? 'Vertrauen und Sicherheit | Docuvate' : 'Trust and security | Docuvate',
      description:
        locale === 'de'
          ? 'Wo Docuvate Cloud Ihre Dokumente speichert, wie Arbeitsbereiche getrennt sind und wie wir sichern. Dazu: Sicherheitslücken melden.'
          : 'Where Docuvate Cloud stores your documents, how workspaces are separated and how we back up. Plus: how to report vulnerabilities.',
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
  const { schema: schemaEntry, labelSet, automation } = shippedEntry(path, locale);
  if (path === '/marktplatz/automationen') {
    return {
      ...base,
      title:
        locale === 'de'
          ? 'Automationen im Marktplatz | Docuvate'
          : 'Automations in the marketplace | Docuvate',
      description:
        locale === 'de'
          ? 'Fertige Automationen für Kündigungsfristen, Rechnungen und Ablage. In Docuvate übernehmen und anpassen.'
          : 'Ready-made automations for notice periods, invoices and filing. Adopt them in Docuvate and adapt them.',
    };
  }
  if (automation) {
    return {
      ...base,
      title: `${automation.name}: Automation | Docuvate`,
      description: automation.desc,
    };
  }
  if (labelSet) {
    return {
      ...base,
      title: `${labelSet.name}: ${locale === 'de' ? 'Label-Set mit' : 'Label set with'} ${labelSet.labels.length} ${locale === 'de' ? 'Labels' : 'labels'} | Docuvate`,
      description: labelSet.description,
    };
  }
  if (schemaEntry) {
    return {
      ...base,
      title: `${schemaEntry.name}: Schema ${locale === 'de' ? 'mit' : 'with'} ${schemaEntry.fields.length} ${locale === 'de' ? 'Feldern' : 'fields'} | Docuvate`,
      description: schemaEntry.description,
    };
  }

  const guideKey = DOCS_GUIDES.find((g) => g[locale] === path)?.key;
  const guide = guideKey ? docsExt[guideKey].meta : undefined;
  if (guide) {
    return { ...base, title: guide.title, description: guide.description };
  }

  const design = designPageAt(path);
  if (design) {
    const { title, lead } = design[locale];
    return {
      ...base,
      title: `${title}${path === '/docs/design' ? '' : ` | ${locale === 'de' ? 'Designsystem' : 'Design system'}`} | Docuvate`,
      description: `${lead} ${locale === 'de' ? 'Aus dem Designsystem von Docuvate, mit Beispielen zum Ausprobieren.' : 'From the Docuvate design system, with examples to try out.'}`,
    };
  }

  const offer = cloudOffer[locale];
  for (const text of ['terms', 'withdrawal', 'dataProcessing'] as const) {
    if (path === LEGAL_TEXTS[text].path) {
      const { title, summary } = offer.legal[text];
      return { ...base, title: `${title} | Docuvate`, description: summary };
    }
  }
  for (const kind of ['withdrawal', 'cancellation'] as const) {
    if (path === DECLARATION_PATHS[kind]) {
      const { title, lead } = offer.form[kind];
      return { ...base, title: `${title} | Docuvate`, description: lead };
    }
  }

  switch (path) {
    case '/preise':
      return { ...base, title: `${offer.pricesNav} | Docuvate`, description: offer.prices.lead };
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
        title: locale === 'de' ? 'API-Referenz | Docuvate' : 'API reference | Docuvate',
        description:
          locale === 'de'
            ? 'HTTP-Schnittstelle von Docuvate für Dokumente, Labels und Ordner: alle Endpunkte mit Parametern und Antworten.'
            : 'The Docuvate HTTP API for documents, labels and folders: every endpoint with its parameters and responses.',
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
        title: `${content.legal.imprint.title} | Docuvate`,
        description:
          locale === 'de'
            ? 'Anbieterkennzeichnung und Kontakt für docuvate.de.'
            : 'Provider identification and contact for docuvate.de.',
      };
    case '/datenschutz':
      return {
        ...base,
        title: `${content.legal.privacy.title} | Docuvate`,
        description:
          locale === 'de'
            ? 'Welche Daten docuvate.de verarbeitet, wozu, und welche Rechte Sie haben.'
            : 'Which data docuvate.de processes, why, and what rights you have.',
      };
    case '/lizenz':
    case '/license':
      return {
        ...base,
        title: `${content.legal.license.title} | Docuvate`,
        description:
          locale === 'de'
            ? 'Die Lizenzen von Docuvate: Community Edition unter der Sustainable Use License 1.0 und Enterprise Edition.'
            : 'The Docuvate licences: Community Edition under the Sustainable Use License 1.0, and Enterprise Edition.',
      };
    default:
      return { ...base, title: 'Docuvate', description: content.landing.meta.description };
  }
}
