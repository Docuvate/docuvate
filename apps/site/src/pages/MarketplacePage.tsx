// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  type LabelSetEntry,
  MARKETPLACE_CATEGORIES,
  type SchemaCatalogEntry,
} from '@docuvate/contracts';
import {
  Briefcase,
  Building2,
  CalendarClock,
  Car,
  FileSignature,
  FileText,
  Flame,
  Gauge,
  Hammer,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  type LucideIcon,
  Package,
  Receipt,
  ReceiptEuro,
  Search,
  Shield,
  ShoppingCart,
  Truck,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useLocale } from '../context/LocaleContext';

const ICONS: Record<string, LucideIcon> = {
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

const CATEGORY_EN: Record<string, string> = {
  finanzen: 'Finance',
  vertraege: 'Contracts',
  energie: 'Energy',
  immobilien: 'Property',
  logistik: 'Logistics',
  personal: 'HR',
  privat: 'Household',
};

const TYPE_LABEL = {
  de: { text: 'Text', date: 'Datum', decimal: 'Zahl', currency: 'Währung' },
  en: { text: 'Text', date: 'Date', decimal: 'Number', currency: 'Currency' },
} as const;

const APP_MARKETPLACE = 'https://app.docuvate.de/marketplace';

function SchemaIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? FileText;
  return <Icon size={size} aria-hidden="true" />;
}

function useCategoryLabel() {
  const { locale } = useLocale();
  return (id: string) =>
    locale === 'en'
      ? (CATEGORY_EN[id] ?? id)
      : (MARKETPLACE_CATEGORIES.find((c) => c.id === id)?.label ?? id);
}

function adoptUrl(entry: SchemaCatalogEntry): string {
  return `${APP_MARKETPLACE}?schema=${encodeURIComponent(entry.id)}`;
}

function adoptLabelsUrl(entry: LabelSetEntry): string {
  return `${APP_MARKETPLACE}/labels?labels=${encodeURIComponent(entry.id)}`;
}

type MarketTab = 'schemas' | 'labels';

export function MarketplacePage({ tab }: { tab: MarketTab }) {
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const labels = tab === 'labels';
  const entries: (SchemaCatalogEntry | LabelSetEntry)[] = labels
    ? [...BUILTIN_LABEL_SETS]
    : [...BUILTIN_SCHEMA_CATALOG];
  const fieldCount = BUILTIN_SCHEMA_CATALOG.reduce((n, e) => n + e.fields.length, 0);
  const labelCount = BUILTIN_LABEL_SETS.reduce((n, e) => n + e.labels.length, 0);
  const itemsOf = (e: SchemaCatalogEntry | LabelSetEntry) =>
    'fields' in e ? e.fields.map((f) => f.label) : e.labels.map((l) => l.name);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (category === 'all' || e.category === category) &&
        (!q ||
          [e.name, e.description, ...e.tags, ...itemsOf(e)].join(' ').toLowerCase().includes(q))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- entries derive from tab
  }, [query, category, tab]);
  const categories = MARKETPLACE_CATEGORIES.filter((c) => entries.some((e) => e.category === c.id));

  return (
    <div className="site-container schemas-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{de ? 'Marktplatz' : 'Marketplace'}</p>
        <h1>{de ? 'Fertige Schemas und Label-Sets' : 'Ready-made schemas and label sets'}</h1>
        <p className="schemas-lead">
          {de
            ? `Schemas legen fest, welche Werte Docuvate aus einer Dokumentart liest: ${BUILTIN_SCHEMA_CATALOG.length} Schemas mit ${fieldCount} Feldern. Label-Sets ordnen Ihre Ablage: ${BUILTIN_LABEL_SETS.length} Sets mit ${labelCount} Labels, deren Beschreibungen Docuvate vom ersten Dokument an erkennt.`
            : `Schemas define which values Docuvate reads from a kind of document: ${BUILTIN_SCHEMA_CATALOG.length} schemas with ${fieldCount} fields. Label sets organise your files: ${BUILTIN_LABEL_SETS.length} sets with ${labelCount} labels whose descriptions Docuvate recognises from the first document on.`}
        </p>
        <p className="schemas-note">
          {de
            ? 'Alles steht unter CC BY 4.0. Übernehmen mit einem Klick, eigene Einträge reichen Sie direkt in der App ein.'
            : 'Everything is licensed CC BY 4.0. Names are currently in German. Adopt with a click; submit your own from within the app.'}
        </p>
      </header>

      <nav className="schemas-tabs" aria-label={de ? 'Bereich' : 'Section'}>
        <Link to={localizePath('/marktplatz')} aria-current={labels ? undefined : 'page'}>
          Schemas <span>{BUILTIN_SCHEMA_CATALOG.length}</span>
        </Link>
        <Link to={localizePath('/marktplatz/labels')} aria-current={labels ? 'page' : undefined}>
          {de ? 'Label-Sets' : 'Label sets'} <span>{BUILTIN_LABEL_SETS.length}</span>
        </Link>
      </nav>

      <div className="schemas-filter">
        <label className="schemas-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              labels
                ? de
                  ? 'Suchen, z. B. Steuer'
                  : 'Search, e.g. tax'
                : de
                  ? 'Suchen, z. B. Rechnung'
                  : 'Search, e.g. invoice'
            }
            aria-label={de ? 'Marktplatz durchsuchen' : 'Search the marketplace'}
          />
        </label>
        <div className="schemas-chips" role="group" aria-label={de ? 'Kategorie' : 'Category'}>
          {[{ id: 'all', label: de ? 'Alle' : 'All' }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              className={category === c.id ? 'on' : undefined}
              onClick={() => setCategory(c.id)}
            >
              {c.id === 'all' ? c.label : catLabel(c.id)}
            </button>
          ))}
        </div>
      </div>

      {list.length ? (
        <ul className="schemas-grid">
          {list.map((e) => (
            <li key={e.id}>
              <Link
                to={localizePath(`/${labels ? 'labels' : 'schemas'}/${e.id}`)}
                className="schemas-card"
              >
                <span className="schemas-card-icon">
                  <SchemaIcon name={e.icon} />
                </span>
                <span className="schemas-card-body">
                  <strong>{e.name}</strong>
                  <span className="schemas-card-meta">
                    {catLabel(e.category)} · {itemsOf(e).length}{' '}
                    {labels ? 'Labels' : de ? 'Felder' : 'fields'}
                  </span>
                  <span className="schemas-card-desc">{e.description}</span>
                  {'labels' in e ? (
                    <span className="labels-chips">
                      {e.labels.slice(0, 4).map((l) => (
                        <span key={l.name} className="labels-chip">
                          <span className="labels-dot" style={{ background: l.color }} />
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

export function LabelSetDetailPage() {
  const { id } = useParams();
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const entry = BUILTIN_LABEL_SETS.find((e) => e.id === id);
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
  const others = BUILTIN_LABEL_SETS.filter((e) => e.id !== entry.id).slice(0, 4);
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
          <p className="schemas-card-meta">
            {entry.labels.length} Labels · Version {entry.version} · {de ? 'von' : 'by'}{' '}
            {entry.author} · CC BY 4.0
          </p>
        </div>
      </header>
      <div className="schemas-actions">
        <a className="btn btn-primary" href={adoptLabelsUrl(entry)}>
          {de ? 'In Docuvate übernehmen' : 'Adopt in Docuvate'}
        </a>
        <Link className="btn btn-secondary" to={localizePath('/#beta')}>
          {de ? 'Noch kein Konto? Zur Beta' : 'No account yet? Join the beta'}
        </Link>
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
                  <span className="labels-dot" style={{ background: l.color }} /> {l.name}
                </th>
                <td>{l.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="schemas-note">
        {de
          ? 'Die Bedeutung sagt Docuvate, wofür ein Label steht. So schlägt es passende Dokumente vor, bevor Sie eines bestätigt haben, und lernt danach aus Ihren Entscheidungen. Labels, die Sie schon haben, behalten Namen und Farbe; Sie wählen beim Übernehmen, welche dazukommen.'
          : 'The meaning tells Docuvate what a label stands for, so it suggests matching documents before you have confirmed any, then learns from your decisions. Labels you already have keep their name and colour; you choose which ones to add.'}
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
                <span className="schemas-card-meta">{e.labels.length} Labels</span>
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
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const entry = BUILTIN_SCHEMA_CATALOG.find((e) => e.id === id);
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
  const related = BUILTIN_SCHEMA_CATALOG.filter(
    (e) => e.category === entry.category && e.id !== entry.id
  ).slice(0, 4);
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
          <p className="schemas-card-meta">
            {entry.fields.length} {de ? 'Felder' : 'fields'} · Version {entry.version} ·{' '}
            {de ? 'von' : 'by'} {entry.author} · CC BY 4.0
          </p>
        </div>
      </header>
      <div className="schemas-actions">
        <a className="btn btn-primary" href={adoptUrl(entry)}>
          {de ? 'In Docuvate übernehmen' : 'Adopt in Docuvate'}
        </a>
        <Link className="btn btn-secondary" to={localizePath('/#beta')}>
          {de ? 'Noch kein Konto? Zur Beta' : 'No account yet? Join the beta'}
        </Link>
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
          ? 'Nach dem Übernehmen gehört das Schema Ihnen: Felder umbenennen, ergänzen oder löschen. Erscheint eine neue Version im Marktplatz, zeigt Docuvate die Änderungen und übernimmt nur, was Sie bestätigen. Jeder gelesene Wert bleibt mit seiner Stelle im Dokument verknüpft.'
          : 'Once adopted, the schema is yours: rename, add or remove fields. When the marketplace publishes a new version, Docuvate shows the changes and only applies what you confirm. Every value read stays linked to its place in the document.'}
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
