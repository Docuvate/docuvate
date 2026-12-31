// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { APP_URL } from '../lib/appUrl';
import {
  type AutomationTemplate,
  type LabelSetEntry,
  localizeCategory,
  type SchemaCatalogEntry,
} from '@docuvate/contracts';
import {
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  Car,
  Euro,
  FileSignature,
  FileText,
  Flame,
  Folder,
  Gauge,
  Hammer,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  ListChecks,
  type LucideIcon,
  Package,
  Receipt,
  ReceiptEuro,
  Search,
  Send,
  Shield,
  ShoppingCart,
  Truck,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useLocale } from '../context/LocaleContext';
import { automationInWords } from '../lib/automationText';
import { useMarketplace } from '../lib/useMarketplace';

const ICONS: Record<string, LucideIcon> = {
  bell: Bell,
  euro: Euro,
  folder: Folder,
  'list-checks': ListChecks,
  send: Send,
  receipt: Receipt,
  zap: Zap,
  'file-signature': FileSignature,
  shield: Shield,
  truck: Truck,
  wallet: Wallet,
  wrench: Wrench,
  'file-text': FileText,
  landmark: Landmark,
  house: House,
  gauge: Gauge,
  car: Car,
  'heart-pulse': HeartPulse,
  package: Package,
  'building-2': Building2,
  'hand-coins': HandCoins,
  'shopping-cart': ShoppingCart,
  hammer: Hammer,
  'calendar-clock': CalendarClock,
  briefcase: Briefcase,
  flame: Flame,
  'receipt-euro': ReceiptEuro,
};

const TYPE_LABEL = {
  de: { text: 'Text', date: 'Datum', decimal: 'Zahl', currency: 'Geldbetrag' },
  en: { text: 'Text', date: 'Date', decimal: 'Number', currency: 'Amount' },
} as const;

const APP_MARKETPLACE = 'https://app.docuvate.de/marketplace';

function SchemaIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? FileText;
  return <Icon size={size} aria-hidden="true" />;
}

/** An entry that is not among the shipped ones may still arrive from the app. */
function Loading() {
  const { locale } = useLocale();
  return (
    <div className="site-container schemas-page">
      <p className="schemas-empty" role="status">
        {locale === 'de' ? 'Wird geladen …' : 'Loading …'}
      </p>
    </div>
  );
}

/** The app is in German; an English page says what to look for there. */
function NameInApp({
  shown,
  all,
}: {
  shown: { id: string; name: string };
  all: readonly { id: string; name: string }[];
}) {
  const name = all.find((e) => e.id === shown.id)?.name;
  if (!name || name === shown.name) return null;
  return (
    <p className="schemas-card-meta">
      In the app: <span lang="de">{name}</span>
    </p>
  );
}

/** Colours come from other people's entries, so only plain hex values reach the page. */
const dotColor = (color: string) => (/^#[0-9a-f]{3,8}$/i.test(color) ? color : 'currentcolor');

/** The app can be newer than this website: a category unknown here has its name from the app. */
function useCategoryLabel() {
  const { locale } = useLocale();
  const { categories } = useMarketplace().market;
  return useCallback(
    (id: string) => {
      const label = localizeCategory(id, locale === 'en' ? 'en' : 'de');
      return label === id ? (categories.find((c) => c.id === id)?.label ?? id) : label;
    },
    [locale, categories]
  );
}

function adoptUrl(entry: SchemaCatalogEntry): string {
  return `${APP_MARKETPLACE}?schema=${encodeURIComponent(entry.id)}`;
}

function adoptLabelsUrl(entry: LabelSetEntry): string {
  return `${APP_MARKETPLACE}/labels?labels=${encodeURIComponent(entry.id)}`;
}

type MarketTab = 'schemas' | 'labels' | 'automations';
type MarketEntry = SchemaCatalogEntry | LabelSetEntry | AutomationTemplate;

const TABS = [
  { id: 'schemas', path: '/marktplatz', detail: 'schemas', list: 'schemas' },
  { id: 'labels', path: '/marktplatz/labels', detail: 'labels', list: 'labelSets' },
  {
    id: 'automations',
    path: '/marktplatz/automationen',
    detail: 'automationen',
    list: 'automations',
  },
] as const;

const TAB_LABEL = {
  de: { schemas: 'Schemas', labels: 'Label-Sets', automations: 'Automationen' },
  en: { schemas: 'Schemas', labels: 'Label sets', automations: 'Automations' },
} as const;

const SEARCH_EXAMPLE = {
  de: { schemas: 'Rechnung', labels: 'Steuer', automations: 'Fristen' },
  en: { schemas: 'invoice', labels: 'tax', automations: 'deadlines' },
} as const;

const describe = (e: MarketEntry) => ('desc' in e ? e.desc : e.description);
const partsOf = (e: MarketEntry) =>
  'fields' in e ? e.fields.map((f) => f.label) : 'labels' in e ? e.labels.map((l) => l.name) : [];

export function MarketplacePage({ tab }: { tab: MarketTab }) {
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const lang = de ? 'de' : 'en';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const { market, original } = useMarketplace();
  const entries: readonly MarketEntry[] = market[current.list];
  const names = original[current.list];
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e, i) =>
        (category === 'all' || e.category === category) &&
        (!q ||
          [
            e.name,
            names[i]?.name,
            catLabel(e.category),
            describe(e),
            ...('tags' in e ? e.tags : []),
            ...partsOf(e),
          ]
            .join(' ')
            .toLowerCase()
            .includes(q))
    );
  }, [query, category, entries, names, catLabel]);
  const categories = [...new Set(entries.map((e) => e.category))].map((id) => ({ id }));
  const meta = (e: MarketEntry) => {
    const n = partsOf(e).length;
    const parts = 'fields' in e ? (de ? 'Felder' : 'fields') : de ? 'Labels' : 'labels';
    return n ? `${catLabel(e.category)} · ${n} ${parts}` : catLabel(e.category);
  };

  return (
    <div className="site-container schemas-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{de ? 'Marktplatz' : 'Marketplace'}</p>
        <h1>{de ? 'Übernehmen, anpassen, fertig' : 'Adopt, adapt, done'}</h1>
        <p className="schemas-lead">
          {de
            ? 'Schemas sagen Docuvate, welche Angaben es lesen soll. Label-Sets bringen Ordnung in Ihre Ablage, und Automationen erledigen Wiederkehrendes.'
            : 'Schemas tell Docuvate which details to read. Label sets bring order to your archive, and automations take care of what keeps coming back.'}
        </p>
        <p className="schemas-note">
          {de
            ? 'Denselben Marktplatz finden Sie in der App unter „Struktur“. Was Sie übernehmen, landet als eigene Kopie bei Ihnen. Eigene Schemas und Label-Sets können Sie dort auch einreichen.'
            : 'You find the same marketplace in the app under “Struktur”. What you adopt becomes your own copy, and you can submit your own schemas and label sets there. There, the names are in German for now.'}
        </p>
      </header>

      <nav className="schemas-tabs" aria-label={de ? 'Bereich' : 'Section'}>
        {TABS.map((t) => (
          <Link
            key={t.id}
            to={localizePath(t.path)}
            aria-current={t.id === tab ? 'page' : undefined}
          >
            {TAB_LABEL[lang][t.id]} <span>{market[t.list].length}</span>
          </Link>
        ))}
      </nav>

      <div className="schemas-filter">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`${de ? 'Suchen, z. B.' : 'Search, e.g.'} ${SEARCH_EXAMPLE[lang][tab]}`}
            aria-label={de ? 'Marktplatz durchsuchen' : 'Search the marketplace'}
          />
        </label>
        <div className="chips" role="group" aria-label={de ? 'Kategorie' : 'Category'}>
          {[{ id: 'all' }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              className="fchip"
              onClick={() => setCategory(c.id)}
            >
              {c.id === 'all' ? (de ? 'Alle' : 'All') : catLabel(c.id)}
            </button>
          ))}
        </div>
      </div>

      {list.length ? (
        <ul className="schemas-grid">
          {list.map((e) => (
            <li key={e.id}>
              <Link to={localizePath(`/${current.detail}/${e.id}`)} className="schemas-card">
                <span className="schemas-card-icon">
                  <SchemaIcon name={e.icon} />
                </span>
                <span className="schemas-card-body">
                  <strong>{e.name}</strong>
                  <span className="schemas-card-meta">{meta(e)}</span>
                  <span className="schemas-card-desc">{describe(e)}</span>
                  {'labels' in e ? (
                    <span className="chips">
                      {e.labels.slice(0, 4).map((l) => (
                        <span key={l.name} className="tagc">
                          <span className="cdot" style={{ background: dotColor(l.color) }} />
                          {l.name}
                        </span>
                      ))}
                      {e.labels.length > 4 ? (
                        <span className="labels-more">+{e.labels.length - 4}</span>
                      ) : null}
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="schemas-empty">{de ? 'Nichts gefunden.' : 'Nothing found.'}</p>
      )}
    </div>
  );
}

/** Null for an automation this version of the site has no words for; the description still shows. */
function wordsOf(entry: AutomationTemplate, locale: 'de' | 'en') {
  try {
    return automationInWords(entry.definition, locale);
  } catch {
    return null;
  }
}

export function AutomationDetailPage() {
  const { id } = useParams();
  const { market, original, settled } = useMarketplace();
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const back = localizePath('/marktplatz/automationen');
  const entry = market.automations.find((e) => e.id === id);
  if (!entry && !settled) return <Loading />;
  if (!entry) {
    return (
      <div className="site-container schemas-page">
        <h1>{de ? 'Automation nicht gefunden' : 'Automation not found'}</h1>
        <Link to={back}>{de ? 'Zum Marktplatz' : 'Back to the marketplace'}</Link>
      </div>
    );
  }
  const flow = wordsOf(entry, de ? 'de' : 'en');
  const parameters = entry.definition.parameters;
  return (
    <div className="site-container schemas-page schemas-detail">
      <nav className="schemas-crumbs" aria-label={de ? 'Brotkrumen' : 'Breadcrumb'}>
        <Link to={back}>{de ? 'Marktplatz · Automationen' : 'Marketplace · Automations'}</Link>
        <span aria-hidden="true">/</span>
        <span>{catLabel(entry.category)}</span>
      </nav>
      <header className="schemas-detail-head">
        <span className="schemas-card-icon schemas-detail-icon">
          <SchemaIcon name={entry.icon} size={26} />
        </span>
        <div>
          <h1>{entry.name}</h1>
          <p className="schemas-lead">{entry.desc}</p>
          <NameInApp shown={entry} all={original.automations} />
        </div>
      </header>
      <div className="schemas-actions">
        <a className="btn primary lg" href={`${APP_MARKETPLACE}/automations`}>
          {de ? 'Im Marktplatz der App öffnen' : 'Open in the app marketplace'}
        </a>
        <a className="btn lg" href={APP_URL}>
          {de ? 'Noch kein Konto? Kostenlos starten' : 'No account yet? Start for free'}
        </a>
      </div>

      {flow ? (
        <>
          <h2>{de ? 'So läuft sie ab' : 'How it runs'}</h2>
          <dl className="automation-flow">
            <div>
              <dt>{de ? 'Wenn' : 'When'}</dt>
              {flow.when.map((x) => (
                <dd key={x}>{x}</dd>
              ))}
            </div>
            {flow.then.length ? (
              <div>
                <dt>{de ? 'Dann' : 'Then'}</dt>
                {flow.then.map((x) => (
                  <dd key={x}>{x}</dd>
                ))}
              </div>
            ) : null}
            {flow.question ? (
              <div>
                <dt>{de ? 'Und fragt Sie' : 'And asks you'}</dt>
                <dd>{flow.question}</dd>
                <dd className="chips">
                  {flow.answers.map((x) => (
                    <span key={x} className="tagc">
                      {x}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        </>
      ) : null}
      <p className="schemas-note">
        {parameters.length
          ? de
            ? `Nach dem Übernehmen stellen Sie ein: ${parameters.map((p) => p.name).join(', ')}. Den Ablauf können Sie danach frei ändern.`
            : `After adopting it, you set: ${parameters.map((p) => p.name).join(', ')}. You can then change the steps as you like.`
          : de
            ? 'Den Ablauf können Sie nach dem Übernehmen frei ändern.'
            : 'After adopting it, you can change the steps as you like.'}
      </p>
    </div>
  );
}

export function LabelSetDetailPage() {
  const { id } = useParams();
  const { market, original, settled } = useMarketplace();
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const entry = market.labelSets.find((e) => e.id === id);
  if (!entry && !settled) return <Loading />;
  if (!entry) {
    return (
      <div className="site-container schemas-page">
        <h1>{de ? 'Label-Set nicht gefunden' : 'Label set not found'}</h1>
        <Link to={localizePath('/marktplatz/labels')}>
          {de ? 'Zum Marktplatz' : 'Back to the marketplace'}
        </Link>
      </div>
    );
  }
  const others = market.labelSets.filter((e) => e.id !== entry.id).slice(0, 4);
  return (
    <div className="site-container schemas-page schemas-detail">
      <nav className="schemas-crumbs" aria-label={de ? 'Brotkrumen' : 'Breadcrumb'}>
        <Link to={localizePath('/marktplatz/labels')}>
          {de ? 'Marktplatz · Label-Sets' : 'Marketplace · Label sets'}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{catLabel(entry.category)}</span>
      </nav>
      <header className="schemas-detail-head">
        <span className="schemas-card-icon schemas-detail-icon">
          <SchemaIcon name={entry.icon} size={26} />
        </span>
        <div>
          <h1>{entry.name}</h1>
          <p className="schemas-lead">{entry.description}</p>
          <NameInApp shown={entry} all={original.labelSets} />
          <p className="schemas-card-meta">
            {entry.labels.length} {de ? 'Labels' : 'labels'} · Version {entry.version} ·{' '}
            {de ? 'von' : 'by'} {entry.author} · CC BY 4.0
          </p>
        </div>
      </header>
      <div className="schemas-actions">
        <a className="btn primary lg" href={adoptLabelsUrl(entry)}>
          {de ? 'In Docuvate übernehmen' : 'Adopt in Docuvate'}
        </a>
        <a className="btn lg" href={APP_URL}>
          {de ? 'Noch kein Konto? Kostenlos starten' : 'No account yet? Start for free'}
        </a>
      </div>

      <h2>Labels</h2>
      <div className="compare-table-wrap">
        <table className="schemas-fields">
          <thead>
            <tr>
              <th scope="col">Label</th>
              <th scope="col">{de ? 'Bedeutung' : 'Meaning'}</th>
            </tr>
          </thead>
          <tbody>
            {entry.labels.map((l) => (
              <tr key={l.name}>
                <th scope="row">
                  <span className="cdot" style={{ background: dotColor(l.color) }} /> {l.name}
                </th>
                <td>{l.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="schemas-note">
        {de
          ? 'Die Bedeutung sagt Docuvate, wofür ein Label steht. So schlägt es passende Dokumente vor, bevor Sie eines bestätigt haben, und lernt danach aus Ihren Entscheidungen. Labels, die Sie schon haben, behalten Namen und Farbe. Sie wählen beim Übernehmen, welche dazukommen.'
          : 'The meaning tells Docuvate what a label stands for, so it suggests matching documents before you have confirmed any, then learns from your decisions. Labels you already have keep their name and colour. You choose which ones to add.'}
      </p>

      <h2>{de ? 'Weitere Label-Sets' : 'More label sets'}</h2>
      <ul className="schemas-grid">
        {others.map((e) => (
          <li key={e.id}>
            <Link to={localizePath(`/labels/${e.id}`)} className="schemas-card">
              <span className="schemas-card-icon">
                <SchemaIcon name={e.icon} />
              </span>
              <span className="schemas-card-body">
                <strong>{e.name}</strong>
                <span className="schemas-card-meta">
                  {e.labels.length} {de ? 'Labels' : 'labels'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SchemaDetailPage() {
  const { id } = useParams();
  const { market, original, settled } = useMarketplace();
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const entry = market.schemas.find((e) => e.id === id);
  if (!entry && !settled) return <Loading />;
  if (!entry) {
    return (
      <div className="site-container schemas-page">
        <h1>{de ? 'Schema nicht gefunden' : 'Schema not found'}</h1>
        <Link to={localizePath('/marktplatz')}>
          {de ? 'Zum Marktplatz' : 'Back to the marketplace'}
        </Link>
      </div>
    );
  }
  const related = market.schemas
    .filter((e) => e.category === entry.category && e.id !== entry.id)
    .slice(0, 4);
  const types = TYPE_LABEL[de ? 'de' : 'en'];

  return (
    <div className="site-container schemas-page schemas-detail">
      <nav className="schemas-crumbs" aria-label={de ? 'Brotkrumen' : 'Breadcrumb'}>
        <Link to={localizePath('/marktplatz')}>
          {de ? 'Marktplatz · Schemas' : 'Marketplace · Schemas'}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{catLabel(entry.category)}</span>
      </nav>
      <header className="schemas-detail-head">
        <span className="schemas-card-icon schemas-detail-icon">
          <SchemaIcon name={entry.icon} size={26} />
        </span>
        <div>
          <h1>{entry.name}</h1>
          <p className="schemas-lead">{entry.description}</p>
          <NameInApp shown={entry} all={original.schemas} />
          <p className="schemas-card-meta">
            {entry.fields.length} {de ? 'Felder' : 'fields'} · Version {entry.version} ·{' '}
            {de ? 'von' : 'by'} {entry.author} · CC BY 4.0
          </p>
        </div>
      </header>
      <div className="schemas-actions">
        <a className="btn primary lg" href={adoptUrl(entry)}>
          {de ? 'In Docuvate übernehmen' : 'Adopt in Docuvate'}
        </a>
        <a className="btn lg" href={APP_URL}>
          {de ? 'Noch kein Konto? Kostenlos starten' : 'No account yet? Start for free'}
        </a>
      </div>

      <h2>{de ? 'Felder' : 'Fields'}</h2>
      <div className="compare-table-wrap">
        <table className="schemas-fields">
          <thead>
            <tr>
              <th scope="col">{de ? 'Feld' : 'Field'}</th>
              <th scope="col">{de ? 'Typ' : 'Type'}</th>
              <th scope="col">{de ? 'Bedeutung' : 'Meaning'}</th>
            </tr>
          </thead>
          <tbody>
            {entry.fields.map((f) => (
              <tr key={f.key}>
                <th scope="row">
                  {f.label}
                  {f.required ? <abbr title={de ? 'Pflichtfeld' : 'Required'}> *</abbr> : null}
                  <code>{f.key}</code>
                </th>
                <td>{types[f.type]}</td>
                <td>{f.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="schemas-note">
        {de
          ? 'Nach dem Übernehmen gehört das Schema Ihnen: Felder umbenennen, ergänzen oder löschen. Erscheint eine neue Version im Marktplatz, zeigt Docuvate die Änderungen und übernimmt nur, was Sie bestätigen.'
          : 'Once adopted, the schema is yours: rename, add or remove fields. When the marketplace publishes a new version, Docuvate shows the changes and only applies what you confirm.'}
      </p>

      {related.length ? (
        <>
          <h2>{de ? 'Ähnliche Schemas' : 'Related schemas'}</h2>
          <ul className="schemas-grid">
            {related.map((e) => (
              <li key={e.id}>
                <Link to={localizePath(`/schemas/${e.id}`)} className="schemas-card">
                  <span className="schemas-card-icon">
                    <SchemaIcon name={e.icon} />
                  </span>
                  <span className="schemas-card-body">
                    <strong>{e.name}</strong>
                    <span className="schemas-card-meta">
                      {e.fields.length} {de ? 'Felder' : 'fields'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
