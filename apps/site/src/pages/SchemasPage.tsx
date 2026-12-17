// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  BUILTIN_SCHEMA_CATALOG,
  SCHEMA_CATALOG_CATEGORIES,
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

const APP_GALLERY = 'https://app.docuvate.de/schemas/gallery';

function SchemaIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? FileText;
  return <Icon size={size} aria-hidden="true" />;
}

function useCategoryLabel() {
  const { locale } = useLocale();
  return (id: string) =>
    locale === 'en'
      ? (CATEGORY_EN[id] ?? id)
      : (SCHEMA_CATALOG_CATEGORIES.find((c) => c.id === id)?.label ?? id);
}

function adoptUrl(entry: SchemaCatalogEntry): string {
  return `${APP_GALLERY}?schema=${encodeURIComponent(entry.id)}`;
}

export function SchemasPage() {
  const { locale, localizePath } = useLocale();
  const catLabel = useCategoryLabel();
  const de = locale === 'de';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const fieldCount = BUILTIN_SCHEMA_CATALOG.reduce((n, e) => n + e.fields.length, 0);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUILTIN_SCHEMA_CATALOG.filter(
      (e) =>
        (category === 'all' || e.category === category) &&
        (!q ||
          [e.name, e.description, ...e.tags, ...e.fields.map((f) => f.label)]
            .join(' ')
            .toLowerCase()
            .includes(q))
    );
  }, [query, category]);

  return (
    <div className="site-container schemas-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{de ? 'Schema-Galerie' : 'Schema gallery'}</p>
        <h1>{de ? 'Fertige Schemas für Ihre Dokumente' : 'Ready-made schemas for your documents'}</h1>
        <p className="schemas-lead">
          {de
            ? `Ein Schema legt fest, welche Werte Docuvate aus einer Dokumentart liest. ${BUILTIN_SCHEMA_CATALOG.length} Schemas mit ${fieldCount} Feldern stehen bereit. Übernehmen Sie eines mit einem Klick und passen Sie es an Ihre Dokumente an.`
            : `A schema defines which values Docuvate reads from a kind of document. ${BUILTIN_SCHEMA_CATALOG.length} schemas with ${fieldCount} fields are ready to use. Adopt one with a click and adapt it to your documents.`}
        </p>
        <p className="schemas-note">
          {de
            ? 'Alle Schemas stehen unter CC BY 4.0. Eigene Schemas reichen Sie direkt in der App ein.'
            : 'All schemas are licensed CC BY 4.0. Field names are currently in German. Submit your own schemas from within the app.'}
        </p>
      </header>

      <div className="schemas-filter">
        <label className="schemas-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={de ? 'Suchen, z. B. Rechnung' : 'Search, e.g. invoice'}
            aria-label={de ? 'Schemas durchsuchen' : 'Search schemas'}
          />
        </label>
        <div className="schemas-chips" role="group" aria-label={de ? 'Kategorie' : 'Category'}>
          {[{ id: 'all', label: de ? 'Alle' : 'All' }, ...SCHEMA_CATALOG_CATEGORIES].map((c) => (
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
              <Link to={localizePath(`/schemas/${e.id}`)} className="schemas-card">
                <span className="schemas-card-icon">
                  <SchemaIcon name={e.icon} />
                </span>
                <span className="schemas-card-body">
                  <strong>{e.name}</strong>
                  <span className="schemas-card-meta">
                    {catLabel(e.category)} · {e.fields.length} {de ? 'Felder' : 'fields'}
                  </span>
                  <span className="schemas-card-desc">{e.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="schemas-empty">
          {de ? 'Kein passendes Schema gefunden.' : 'No matching schema found.'}
        </p>
      )}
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
        <Link to={localizePath('/schemas')}>{de ? 'Zur Galerie' : 'Back to the gallery'}</Link>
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
        <Link to={localizePath('/schemas')}>{de ? 'Schema-Galerie' : 'Schema gallery'}</Link>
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
                  {f.required ? (
                    <abbr title={de ? 'Pflichtfeld' : 'Required'}> *</abbr>
                  ) : null}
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
          ? 'Nach dem Übernehmen gehört das Schema Ihnen: Felder umbenennen, ergänzen oder löschen. Erscheint eine neue Version in der Galerie, zeigt Docuvate die Änderungen und übernimmt nur, was Sie bestätigen. Jeder gelesene Wert bleibt mit seiner Stelle im Dokument verknüpft.'
          : 'Once adopted, the schema is yours: rename, add or remove fields. When the gallery publishes a new version, Docuvate shows the changes and only applies what you confirm. Every value read stays linked to its place in the document.'}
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
