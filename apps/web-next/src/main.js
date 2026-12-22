// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Docuvate Next web app. Started as a 1:1 port of the "Docuvate Next" prototype; the sample data
 * is replaced by the Docuvate API screen by screen (see docs/web-next.md). */
// Self-hosted (no request to Google; allows a strict Content-Security-Policy).
import '@fontsource-variable/inter/wght.css';
import './styles.css';

import { DEADLINE_REMIND_DAYS, fieldRoleFitsType, isDateFieldRole, SCHEMA_FIELD_ROLE_LABELS, SCHEMA_FIELD_ROLES } from '@docuvate/contracts';
import htm from 'htm';
import { icons as lucideIcons } from 'lucide';
import React, {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';

import { buildObjects, loadLayout, loadPages, NoPreviewError, pageText } from './editor/documentLayout.js';
import { editCell, loadRegions, overlap, regionToObject, removeObject, saveObject } from './editor/regions.js';

import { api, onUnauthorized } from './api/client.js';
import { installErrorReporting, reportError } from './error-reporting.js';
import { loadWebExtension } from './extensions.js';
import { authClient, getSession, initials, signIn, signInWithPasskey, signOut, verifySecondFactor } from './api/session.js';
import * as Api from './api/actions.js';
import { downloadCsv } from './lib-csv.js';
import { errorText, t } from './i18n.js';
import { loadDocument, loadWorkspace, mapSchema, markDuplicates, toDraft } from './api/workspace.js';

const html = htm.bind(React.createElement);
const BASE = import.meta.env.BASE_URL;
installErrorReporting();



/* ---------- icons (Lucide) ---------- */
const pascal = (n) => n.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
function iconNodes(name) {
  const set = lucideIcons;
  let node = set[pascal(name)];
  if (!node) return null;
  if (Array.isArray(node) && node[0] === 'svg') node = node[2];
  return node;
}
function Icon({ n, s = 16, c }) {
  const nodes = iconNodes(n);
  const kids = nodes
    ? nodes.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))
    : [React.createElement('rect', { key: 0, x: 4, y: 4, width: 16, height: 16, rx: 3 })];
  return React.createElement(
    'svg',
    { width: s, height: s, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: c ? { color: c } : undefined, className: 'ico-svg', focusable: 'false' },
    kids
  );
}

/* ---------- persistence (per viewer, optional) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('dvx.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('dvx.' + k, JSON.stringify(v)); } catch {} },
};
function usePersisted(key, initial) {
  const [v, setV] = useState(() => store.get(key, initial));
  useEffect(() => { store.set(key, v); }, [key, v]);
  return [v, setV];
}

/* ---------- formatting ---------- */
const fmtMoney = (v, cur = 'EUR') => v == null ? '—' : new Intl.NumberFormat('de-DE', { style: 'currency', currency: cur }).format(v);
const fmtNum = (v, d = 0) => v == null ? '—' : new Intl.NumberFormat('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d }).format(v);
const fmtDate = (s) => { if (!s) return '—'; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
const pct = (v) => `${Math.round(v * 100)} %`;
const uid = () => Math.random().toString(36).slice(2, 9);


/* States: uploaded → queued → processing → partial → review → ready → published | failed */
const STATE = {
  uploaded: { label: 'Hochgeladen', cls: 'b-neutral', dot: 'var(--muted)' },
  queued: { label: 'In Warteschlange', cls: 'b-neutral', dot: 'var(--muted)' },
  processing: { label: 'Wird analysiert', cls: 'b-info', dot: 'var(--info)' },
  partial: { label: 'Teilweise analysiert', cls: 'b-warn', dot: 'var(--warn)' },
  review: { label: 'Prüfung nötig', cls: 'b-acc', dot: 'var(--accent)' },
  ready: { label: 'Bereit', cls: 'b-ok', dot: 'var(--ok)' },
  published: { label: 'Veröffentlicht', cls: 'b-ok', dot: 'var(--ok)' },
  failed: { label: 'Fehlgeschlagen', cls: 'b-err', dot: 'var(--err)' },
};

const STAGES = ['Upload', 'Text', 'Layout', 'Klassifikation', 'Felder', 'Tabellen'];

/* ---------- workspace (filled from the API by applyWorkspace) ---------- */
let FOLDERS = [];
let SMART = [];
let LABELS = [];
let DOCS = [];
const FIELD_TYPES = [
  { id: 'text', label: 'Text', icon: 'type' }, { id: 'integer', label: 'Ganzzahl', icon: 'hash' }, { id: 'decimal', label: 'Dezimalzahl', icon: 'sigma' },
  { id: 'date', label: 'Datum', icon: 'calendar' }, { id: 'daterange', label: 'Zeitraum', icon: 'calendar-range' }, { id: 'boolean', label: 'Ja/Nein', icon: 'toggle-left' },
  { id: 'enum', label: 'Auswahl', icon: 'list' }, { id: 'currency', label: 'Geldbetrag', icon: 'euro' }, { id: 'quantity', label: 'Menge + Einheit', icon: 'gauge' },
  { id: 'person', label: 'Person', icon: 'user' }, { id: 'org', label: 'Organisation', icon: 'building-2' }, { id: 'address', label: 'Adresse', icon: 'map-pin' },
  { id: 'bank', label: 'Bankverbindung', icon: 'landmark' }, { id: 'ref', label: 'Referenz-ID', icon: 'fingerprint' },
];
const typeOf = (id) => FIELD_TYPES.find((t) => t.id === id) || FIELD_TYPES[0];
const sf = (id, name, type, req = false, extra = {}) => ({ id, name, key: id, type, required: req, card: 'one', desc: '', pos: [], neg: [], norm: '', valid: '', policy: 'review-below', threshold: 0.85, evidence: true, ...extra });
let SCHEMAS = [];
/* Marketplace: shipped and community schemas and label sets from the API, with adoption counts. */
let marketPromise = null;
const loadMarketplace = (fresh = false) => {
  if (fresh) marketPromise = null;
  return (marketPromise ??= Api.getMarketplace().catch((e) => { marketPromise = null; throw e; }));
};
const CATALOG_TYPE_LABEL = { text: 'Text', date: 'Datum', decimal: 'Zahl', currency: 'Geldbetrag' };
const catalogFrom = (c) => ({ desc: c.description, fields: c.fields.map((f) => sf(f.key, f.label, f.type, f.required, { desc: f.description || '', pos: f.examples || [], role: f.role || null })), assign: { labelIds: [] } });
const catalogRef = (c) => ({ id: c.id, version: c.version });
/* What a newer gallery version adds or renames compared with the user's schema. Own fields stay untouched. */
function catalogDiff(s, entry) {
  const mine = new Map(s.fields.map((f) => [f.key, f]));
  const added = entry.fields.filter((f) => !mine.has(f.key));
  const renamed = entry.fields.filter((f) => mine.has(f.key) && mine.get(f.key).name !== f.label);
  return { added, renamed };
}
const SUBMISSION_STATUS = { pending: ['In Prüfung', 'b-warn'], published: ['Veröffentlicht', 'b-ok'], merged: ['Übernommen', 'b-ok'], rejected: ['Abgelehnt', 'b-err'] };
const CC_BY = html`<a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noreferrer">CC BY 4.0</a>`;
const usesLabel = (n) => (n === 1 ? '1 Arbeitsbereich' : `${fmtNum(n)} Arbeitsbereiche`);
const labelKey = (n) => n.trim().toLowerCase();
/* State of a label set in this workspace: which of its labels exist, and whether a newer version adds some. */
function labelSetState(set, tags) {
  const have = new Map(tags.map((t) => [labelKey(t.name), t]));
  const present = set.labels.filter((l) => have.has(labelKey(l.name)));
  const fromSet = tags.filter((t) => t.catalog?.id === set.id);
  const outdated = fromSet.length > 0 && fromSet.some((t) => t.catalog.version < set.version);
  return { present, missing: set.labels.filter((l) => !have.has(labelKey(l.name))), adopted: fromSet.length > 0, outdated };
}
const Swatch = ({ c }) => html`<span class="lbl-dot" style=${{ background: c || 'var(--muted)' }}></span>`;

function SubmitDialog({ onClose, initialKind = 'schema', initialSchemaId, categories }) {
  const { S, A } = useApp();
  const myLabels = S.tags.filter((t) => !t.isInbox);
  const [kind, setKind] = useState(initialKind);
  const [schemaId, setSchemaId] = useState(initialSchemaId || S.schemas.find((x) => x.fields.length)?.id || '');
  const [labelIds, setLabelIds] = useState([]);
  const [setName, setSetName] = useState('');
  const [setDesc, setSetDesc] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'privat');
  const [tags, setTags] = useState('');
  const [author, setAuthor] = useState(S.user?.name ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const sc = S.schemas.find((x) => x.id === schemaId);
  const replaces = kind === 'schema' && sc?.catalog?.id.startsWith('c-') ? sc.catalog.id : '';
  const ready = kind === 'schema' ? !!sc : labelIds.length > 0 && setName.trim();
  const toggle = (id) => setLabelIds(labelIds.includes(id) ? labelIds.filter((x) => x !== id) : [...labelIds, id]);
  async function send() {
    setBusy(true);
    const common = { kind, category, tags: tags.split(',').map((t) => t.trim()).filter(Boolean), authorName: author.trim(), note: note.trim() };
    try {
      await Api.submitToMarketplace(kind === 'schema' ? { ...common, schemaId, ...(replaces ? { replacesEntryId: replaces } : {}) } : { ...common, labelIds, name: setName.trim(), description: setDesc.trim(), icon: 'package' });
      A.toast('Eingereicht. Sie sehen den Status unter „Meine Einreichungen“.'); onClose(true);
    } catch (e) {
      A.toast(e.key?.includes('notYourEntry') ? 'Dieser Eintrag stammt von jemand anderem. Speichern Sie eine Kopie, um sie einzureichen.' : e.key?.includes('tooManyPending') ? 'Sie haben schon fünf Einreichungen in Prüfung.' : 'Nicht eingereicht: ' + e.message);
      setBusy(false);
    }
  }
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && onClose(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Für den Marktplatz einreichen" style=${{ padding: 16, maxWidth: 540 }}>
    <div style=${{ display: 'flex', alignItems: 'center', marginBottom: 12 }}><b style=${{ fontSize: 15 }}>Für den Marktplatz einreichen</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} onClick=${() => onClose(false)} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div class="cs-form">
      <div class="seg" role="group" aria-label="Art">${[['schema', 'Schema'], ['labels', 'Label-Set']].map(([k, l]) => html`<button key=${k} class=${kind === k ? 'on' : ''} aria-pressed=${kind === k} onClick=${() => setKind(k)}>${l}</button>`)}</div>
      ${kind === 'schema' ? html`
        <div class="form-row"><label for="sub-schema">Schema</label><select id="sub-schema" class="input" value=${schemaId} onChange=${(e) => setSchemaId(e.target.value)}>${S.schemas.filter((x) => x.fields.length).map((x) => html`<option key=${x.id} value=${x.id}>${x.name} · ${x.fields.length} Felder</option>`)}</select></div>
        ${replaces ? html`<p class="muted" style=${{ fontSize: 12, margin: 0 }}>Dieses Schema stammt aus dem Marktplatz. Wenn Sie es selbst eingereicht haben, wird daraus eine neue Version.</p>` : null}`
      : html`
        <div class="form-row"><label for="sub-name">Name des Sets</label><input id="sub-name" class="input" maxlength="80" placeholder="z. B. Hundehaltung" value=${setName} onInput=${(e) => setSetName(e.target.value)} /></div>
        <div class="form-row"><label for="sub-desc">Wofür?</label><input id="sub-desc" class="input" maxlength="500" value=${setDesc} onInput=${(e) => setSetDesc(e.target.value)} /></div>
        <div class="form-row"><label>Labels (${labelIds.length})</label><div class="lbl-pick">${myLabels.length ? myLabels.map((t) => html`<label key=${t.id} class="lbl-opt"><input type="checkbox" checked=${labelIds.includes(t.id)} onChange=${() => toggle(t.id)} /><${Swatch} c=${t.color} />${t.name}${t.description ? '' : html`<span class="muted" title="Ohne Beschreibung erkennt Docuvate das Label erst nach ein paar Bestätigungen.">· ohne Beschreibung</span>`}</label>`) : html`<span class="muted">Noch keine Labels angelegt.</span>`}</div></div>`}
      <div class="form-row"><label for="sub-cat">Kategorie</label><select id="sub-cat" class="input" value=${category} onChange=${(e) => setCategory(e.target.value)}>${categories.map((c) => html`<option key=${c.id} value=${c.id}>${c.label}</option>`)}</select></div>
      <div class="form-row"><label for="sub-tags">Stichwörter</label><input id="sub-tags" class="input" placeholder="z. B. Steuer, Hund" value=${tags} onInput=${(e) => setTags(e.target.value)} /></div>
      <div class="form-row"><label for="sub-author">Angezeigt als</label><input id="sub-author" class="input" maxlength="80" value=${author} onInput=${(e) => setAuthor(e.target.value)} /></div>
      <div class="form-row"><label for="sub-note">Hinweis für die Prüfung</label><textarea id="sub-note" class="input" rows="3" maxlength="1000" placeholder="Für welche Dokumente ist es gedacht?" value=${note} onInput=${(e) => setNote(e.target.value)}></textarea></div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Eingereicht werden nur Namen, Beschreibungen, Farben und Felddefinitionen. Dokumente, Beispielwerte und Zuordnungen bleiben in Ihrem Arbeitsbereich. Mit dem Einreichen stellen Sie den Eintrag unter ${CC_BY}.</p>
    </div>
    <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}><button class="btn" onClick=${() => onClose(false)}>Abbrechen</button><button class="btn primary" disabled=${busy || !ready} onClick=${send}><${Icon} n="send" s=${14} />Einreichen</button></div>
  </div></div>`;
}

function MySubmissions({ refresh }) {
  const [list, setList] = useState(null);
  useEffect(() => { Api.myMarketplaceSubmissions().then(setList).catch(() => setList([])); }, [refresh]);
  if (!list?.length) return null;
  return html`<div class="gal-mine"><div class="section-t">Meine Einreichungen</div>
    ${list.map((x) => { const [l, b] = SUBMISSION_STATUS[x.status]; return html`<div key=${x.id} class="gal-sub"><${Icon} n=${x.kind === 'labels' ? 'tags' : x.icon} s=${15} /><span style=${{ fontWeight: 600 }}>${x.name}</span><span class="muted" style=${{ fontSize: 12 }}>${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${new Date(x.createdAt).toLocaleDateString('de-DE')}</span><span class=${'badge ' + b} style=${{ marginLeft: 'auto' }}>${l}</span>${x.reviewNote ? html`<div class="muted gal-sub-note">${x.reviewNote}</div>` : null}</div>`; })}
  </div>`;
}

function MarketReview() {
  const { A } = useApp();
  const [list, setList] = useState(null);
  const [cats, setCats] = useState([]);
  const [notes, setNotes] = useState({});
  const load = () => Api.pendingMarketplaceSubmissions().then(setList).catch((e) => { setList([]); A.toast(e.message); });
  useEffect(() => { load(); loadMarketplace().then((m) => setCats(m.categories)).catch(() => {}); }, []);
  const catLabel = (id) => cats.find((c) => c.id === id)?.label ?? id;
  async function decide(x, decision) {
    try { await Api.reviewMarketplaceSubmission(x.id, decision, notes[x.id] ?? ''); A.toast(decision === 'publish' ? `„${x.name}“ ist jetzt im Marktplatz.` : 'Abgelehnt.'); loadMarketplace(true); load(); }
    catch (e) { A.toast('Nicht gespeichert: ' + e.message); }
  }
  if (!list) return html`<p class="muted">Wird geladen …</p>`;
  if (!list.length) return html`<div class="empty"><h3>Nichts zu prüfen</h3><p>Neue Einreichungen aus dem Marktplatz erscheinen hier.</p></div>`;
  return html`<div style=${{ display: 'grid', gap: 12 }}>${list.map((x) => html`<div key=${x.id} class="card" style=${{ padding: 14, display: 'grid', gap: 8 }}>
    <div style=${{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><${Icon} n=${x.kind === 'labels' ? 'tags' : x.icon} /><b>${x.name}</b><span class="muted" style=${{ fontSize: 12 }}>${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${catLabel(x.category)} · von ${x.authorName || 'ohne Namen'} · ${new Date(x.createdAt).toLocaleDateString('de-DE')}</span>${x.replacesEntryId ? html`<span class="badge b-neutral" style=${{ marginLeft: 'auto' }}>Neue Version</span>` : null}</div>
    ${x.description ? html`<div class="t2" style=${{ fontSize: 13 }}>${x.description}</div>` : null}
    ${x.note ? html`<div class="reason"><${Icon} n="message-square" /><span>${x.note}</span></div>` : null}
    ${x.kind === 'labels'
      ? html`<table class="gal-fields"><tbody>${x.labels.map((l) => html`<tr key=${l.name}><td><${Swatch} c=${l.color} /> <b>${l.name}</b>${l.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${l.description}</div>` : html`<div class="muted" style=${{ fontSize: 12 }}>ohne Beschreibung</div>`}</td></tr>`)}</tbody></table>`
      : html`<table class="gal-fields"><tbody>${x.fields.map((f) => html`<tr key=${f.key}><td><b>${f.label}</b>${f.required ? ' *' : ''}<span class="muted"> · ${f.key}</span>${f.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${f.description}</div>` : null}</td><td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td></tr>`)}</tbody></table>`}
    <input class="input" placeholder="Notiz an die einreichende Person (optional)" value=${notes[x.id] ?? ''} onInput=${(e) => setNotes({ ...notes, [x.id]: e.target.value })} />
    <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button class="btn" onClick=${() => decide(x, 'reject')}>Ablehnen</button><button class="btn primary" onClick=${() => decide(x, 'publish')}><${Icon} n="check" s=${14} />Veröffentlichen</button></div>
  </div>`)}</div>`;
}

function Marketplace({ tab: initialTab = 'schemas' }) {
  const { S, A } = useApp();
  const [market, setMarket] = useState(null);
  const [tab, setTab] = useState(initialTab);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [pick, setPick] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [submit, setSubmit] = useState(false);
  const [subRefresh, setSubRefresh] = useState(0);
  useEffect(() => {
    loadMarketplace(true).then((m) => {
      setMarket(m);
      const want = queryParam('schema') || queryParam('labels');
      if (want) { const t = queryParam('labels') ? 'labels' : 'schemas'; setTab(t); const e = (t === 'labels' ? m.labelSets : m.schemas).find((x) => x.id === want); if (e) show(e, t); }
    }).catch((e) => setError(e.message));
  }, []);
  const show = (e, t = tab) => {
    setOpen(e ? { ...e, kind: t } : null);
    if (e && t === 'labels') setPick(labelSetState(e, S.tags).missing.map((l) => l.name));
    history.replaceState(null, '', BASE + 'marketplace' + (t === 'labels' ? '/labels' : '') + (e ? `?${t === 'labels' ? 'labels' : 'schema'}=` + encodeURIComponent(e.id) : ''));
  };
  const switchTab = (t) => { setTab(t); setOpen(null); setFilter('all'); history.replaceState(null, '', BASE + 'marketplace' + (t === 'labels' ? '/labels' : '')); };
  const existing = (c) => S.schemas.find((x) => x.catalog?.id === c.id) ?? S.schemas.find((x) => x.name.trim().toLowerCase() === c.name.toLowerCase());
  const entries = !market ? [] : tab === 'labels' ? market.labelSets : market.schemas;
  const text = (c) => [c.name, c.description, ...c.tags, ...(tab === 'labels' ? c.labels.map((l) => l.name) : c.fields.map((f) => f.label))].join(' ').toLowerCase();
  const list = entries.filter((c) => (filter === 'all' || c.category === filter) && (!q.trim() || text(c).includes(q.trim().toLowerCase())));
  const catLabel = (id) => market?.categories.find((x) => x.id === id)?.label ?? id;
  async function adoptSchema(c) {
    setBusy(true);
    const id = await A.newSchema(c.name, c.icon, catalogFrom(c), catalogRef(c));
    setBusy(false);
    if (id) { loadMarketplace(true); A.toast(`„${c.name}“ übernommen. Weisen Sie jetzt Dokumente zu.`); nav('schema/' + id + '/assign'); }
  }
  async function adoptLabels(c, names) {
    setBusy(true);
    const r = await A.adoptLabelSet(c.id, names);
    setBusy(false);
    if (r) { loadMarketplace(true).then(setMarket).catch(() => {}); show(null); }
  }
  const counts = { schemas: market?.schemas.length ?? 0, labels: market?.labelSets.length ?? 0 };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Marktplatz' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Marktplatz</h1><p>Fertige Schemas und Label-Sets für häufige Dokumente. Übernehmen, anpassen, fertig. Alles landet als Kopie in Ihrem Arbeitsbereich; neue Versionen bietet Docuvate Ihnen an.</p></div>
      <div class="act"><button class="btn" onClick=${() => setSubmit(true)}><${Icon} n="share-2" />Eigenes einreichen</button></div></div>
    <div class="se-tabs gal-tabs" role="tablist">${[['schemas', 'Schemas'], ['labels', 'Label-Sets']].map(([k, l]) => html`<button key=${k} role="tab" aria-selected=${tab === k} class=${'rtab' + (tab === k ? ' on' : '')} onClick=${() => switchTab(k)}>${l}${market ? html` <span class="muted num">${counts[k]}</span>` : null}</button>`)}</div>
    <${MySubmissions} refresh=${subRefresh} />
    ${error ? html`<div class="reason"><${Icon} n="triangle-alert" c="var(--err)" /><span>${error}</span></div>` : !market ? html`<p class="muted">Wird geladen …</p>` : html`
    <div class="gal-filter">
      <div class="search-inline"><${Icon} n="search" s=${14} /><input class="input" type="search" placeholder=${tab === 'labels' ? 'Suchen, z. B. Steuer oder Vermietung' : 'Suchen, z. B. Rechnung oder Zählerstand'} aria-label="Marktplatz durchsuchen" value=${q} onInput=${(e) => setQ(e.target.value)} /></div>
      <div class="chips">${[{ id: 'all', label: 'Alle' }, ...market.categories.filter((c) => entries.some((e) => e.category === c.id))].map((c) => html`<button key=${c.id} class=${'chip' + (filter === c.id ? ' on' : '')} aria-pressed=${filter === c.id} onClick=${() => setFilter(c.id)}>${c.label}</button>`)}</div>
    </div>
    ${list.length ? html`<div class="sch-list">${list.map((c) => {
      let badge = null;
      if (tab === 'labels') { const st = labelSetState(c, S.tags); badge = st.outdated ? html`<span class="badge b-warn">Update</span>` : !st.missing.length ? html`<span class="badge b-ok">Vorhanden</span>` : st.present.length ? html`<span class="badge b-neutral">${st.present.length}/${c.labels.length}</span>` : null; }
      else { const have = existing(c); badge = have?.catalog?.id === c.id && have.catalog.version < c.version ? html`<span class="badge b-warn">Update</span>` : have ? html`<span class="badge b-ok">Vorhanden</span>` : null; }
      return html`<button key=${c.id} class="sch gal-card" onClick=${() => show(c)}>
      <div class="top-row"><span class="ic"><${Icon} n=${c.icon} /></span><div style=${{ flex: 1, textAlign: 'left' }}><div style=${{ fontWeight: 650 }}>${c.name}</div><div class="muted" style=${{ fontSize: 12 }}>${catLabel(c.category)} · ${tab === 'labels' ? `${c.labels.length} Labels` : `${c.fields.length} Felder`}${c.source === 'community' ? ' · Community' : ''}</div></div>${badge}</div>
      <div class="t2" style=${{ fontSize: 12.5, textAlign: 'left' }}>${c.description}</div>
      ${tab === 'labels' ? html`<div class="gal-tags">${c.labels.slice(0, 5).map((l) => html`<span key=${l.name} class="chip lbl-chip"><${Swatch} c=${l.color} />${l.name}</span>`)}${c.labels.length > 5 ? html`<span class="muted" style=${{ fontSize: 12 }}>+${c.labels.length - 5}</span>` : null}</div>` : null}
      <div class="gal-tags">${c.tags.map((t) => html`<span key=${t} class="badge b-neutral">${t}</span>`)}${c.adoptions ? html`<span class="muted gal-uses"><${Icon} n="users" s=${12} />${usesLabel(c.adoptions)}</span>` : null}</div>
    </button>`; })}</div>` : html`<div class="empty"><h3>Nichts gefunden</h3><p>Versuchen Sie einen anderen Begriff oder reichen Sie Ihr eigenes ein.</p></div>`}`}
  </div></div>
  ${open && open.kind === 'schemas' && html`<div class="drawer" role="dialog" aria-label=${open.name}><div class="dh"><${Icon} n=${open.icon} />${open.name}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => show(null)}><${Icon} n="x" /></button></div>
    <div class="db cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 12 }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <table class="gal-fields"><thead><tr><th>Feld</th><th>Typ</th></tr></thead><tbody>${open.fields.map((f) => html`<tr key=${f.key}><td><b>${f.label}</b>${f.required ? html`<span class="muted"> *</span>` : null}${f.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${f.description}</div>` : null}</td><td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td></tr>`)}</tbody></table>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>* Pflichtfeld. Felder können Sie nach dem Übernehmen umbenennen, ergänzen oder löschen. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="df">${existing(open) ? html`<a class="btn" href=${BASE + 'schema/' + existing(open).id}>Vorhandenes öffnen</a>` : null}<button class="btn primary" disabled=${busy} onClick=${() => adoptSchema(open)}>${existing(open) ? 'Noch einmal übernehmen' : 'Übernehmen'}</button></div>
  </div>`}
  ${open && open.kind === 'labels' && (() => { const st = labelSetState(open, S.tags); const has = new Set(st.present.map((l) => labelKey(l.name))); return html`<div class="drawer" role="dialog" aria-label=${open.name}><div class="dh"><${Icon} n=${open.icon} />${open.name}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => show(null)}><${Icon} n="x" /></button></div>
    <div class="db cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 12 }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <div class="lbl-list">${open.labels.map((l) => { const exists = has.has(labelKey(l.name)); return html`<label key=${l.name} class=${'lbl-row' + (exists ? ' have' : '')}><input type="checkbox" disabled=${exists} checked=${exists || pick.includes(l.name)} onChange=${() => setPick(pick.includes(l.name) ? pick.filter((x) => x !== l.name) : [...pick, l.name])} /><div><div><${Swatch} c=${l.color} /> <b>${l.name}</b>${exists ? html` <span class="badge b-ok">vorhanden</span>` : null}</div><div class="muted" style=${{ fontSize: 12 }}>${l.description}</div></div></label>`; })}</div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Die Beschreibung sagt Docuvate, wofür ein Label steht. So kommen erste Vorschläge, bevor Sie Dokumente bestätigt haben. Vorhandene Labels behalten Namen und Farbe. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="df">${st.outdated ? html`<button class="btn" disabled=${busy} onClick=${() => adoptLabels(open)}>Auf Version ${open.version} aktualisieren</button>` : null}<button class="btn primary" disabled=${busy || !pick.length} onClick=${() => adoptLabels(open, pick)}>${pick.length ? `${pick.length} Label${pick.length === 1 ? '' : 's'} übernehmen` : 'Alles vorhanden'}</button></div>
  </div>`; })()}
  ${submit && market && html`<${SubmitDialog} initialKind=${tab === 'labels' ? 'labels' : 'schema'} categories=${market.categories} onClose=${(sent) => { setSubmit(false); if (sent) setSubRefresh((n) => n + 1); }} />`}
  </${Fragment}>`;
}


/* ---------- app context ---------- */
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);
/* Path routing: /documents, /doc/<id>, /settings/<area>. Same-origin links are intercepted so a click
 * changes the path without reloading the page; old #-links (from mails or bookmarks) are converted on load. */
const pathOf = () => decodeURIComponent(location.pathname.slice(BASE.length - 1)).replace(/^\/+|\/+$/g, '');
/*
 * Deleting documents: they disappear at once and the API call follows after a short grace period,
 * so "Rückgängig" in the toast can restore them without a trash. Leaving the page sends what is
 * pending (keepalive), so nothing is half done.
 */
const DELETE_GRACE_MS = 6000;
const pendingDeletes = new Set();
function deleteDocumentNow(id, keepalive = false) {
  return fetch(`/api/v1/documents/${id}`, { method: 'DELETE', credentials: 'include', keepalive }).then((r) => { if (!r.ok && r.status !== 404) throw new Error(`HTTP ${r.status}`); });
}
window.addEventListener('pagehide', () => {
  for (const p of pendingDeletes) { clearTimeout(p.timer); p.ids.forEach((id) => { deleteDocumentNow(id, true).catch(() => {}); }); }
  pendingDeletes.clear();
});

function nav(path, { replace = false } = {}) {
  const target = BASE + path.replace(/^\/+/, '');
  if (location.pathname + location.search !== target) history[replace ? 'replaceState' : 'pushState'](null, '', target);
  window.dispatchEvent(new Event('docuvate:navigate'));
}
function useLocation() {
  const [, bump] = useState(0);
  useEffect(() => { const on = () => bump((n) => n + 1); window.addEventListener('popstate', on); window.addEventListener('docuvate:navigate', on); return () => { window.removeEventListener('popstate', on); window.removeEventListener('docuvate:navigate', on); }; }, []);
  return location.pathname + location.search;
}
function useRoute() {
  useLocation();
  return (pathOf() || 'overview').split('/');
}
const queryParam = (k) => new URLSearchParams(location.search).get(k) || '';
function adoptLegacyHash() {
  const h = location.hash.replace(/^#\/?/, '');
  if (!h) return;
  history.replaceState(null, '', BASE + h.replace(/^\/+/, ''));
}
adoptLegacyHash();
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !u.pathname.startsWith(BASE) || u.pathname.startsWith(BASE + 'api/') || u.pathname.startsWith(BASE + 'classic/')) return;
  e.preventDefault();
  nav(u.pathname.slice(BASE.length) + u.search);
});

/* open work derived from documents: what needs a person */
function openItems(docs) {
  const items = [];
  for (const d of docs) {
    if (d.state === 'failed') items.push({ id: d.id + ':fail', doc: d, kind: 'error', title: 'Texterkennung erneut starten', detail: `${d.title} · ${d.note ?? 'Grund unbekannt'}`, icon: 'triangle-alert', tone: 'err' });
    if (d.dupOf) items.push({ id: d.id + ':dup', doc: d, kind: 'duplicate', title: 'Mögliches Duplikat prüfen', detail: `${d.title} · sehr ähnlich wie „${d.dupTitle}“`, icon: 'copy', tone: 'warn' });
    if (!d.schema && d.state !== 'failed' && d.state !== 'queued' && d.state !== 'processing') items.push({ id: d.id + ':cls', doc: d, kind: 'classify', title: 'Dokumenttyp bestimmen', detail: `${d.title} · ${d.note || 'kein Schema zugeordnet'}`, icon: 'shapes', tone: 'info' });
    for (const fl of d.fields || []) {
      if (d.dupOf) continue;
      if (fl.st === 'missing' && !fl.notPresent) items.push({ id: d.id + ':' + fl.key, doc: d, field: fl, kind: 'missing', title: `${fl.label} fehlt`, detail: `${d.title} · Pflichtfeld laut Schema nicht gefunden`, icon: 'circle-dashed', tone: 'warn' });
      else if (fl.st === 'extracted' && fl.conf < 0.85) items.push({ id: d.id + ':' + fl.key, doc: d, field: fl, kind: 'uncertain', title: `${fl.label} bestätigen`, detail: `${d.title} · ${fl.alt ? 'zwei Kandidaten' : 'Konfidenz ' + pct(fl.conf)}`, icon: 'circle-help', tone: 'acc' });
    }
  }
  return items;
}

/* ---------- shared bits ---------- */
const Badge = ({ state }) => { const s = STATE[state]; return html`<span class=${'badge ' + s.cls}><span class="state-dot" style=${{ background: s.dot }}></span>${s.label}</span>`; };
const Toggle = ({ on, set, label }) => html`<button class="toggle" role="switch" aria-checked=${on} aria-label=${label} onClick=${() => set(!on)}></button>`;
function confTone(c) { return c >= 0.9 ? 'b-ok' : c >= 0.75 ? 'b-warn' : 'b-acc'; }
const ValState = ({ st, conf }) => {
  const map = { confirmed: ['var(--ok)', 'Bestätigt'], corrected: ['var(--ok)', 'Korrigiert'], extracted: [conf >= 0.85 ? 'var(--text-2)' : 'var(--warn)', conf >= 0.85 ? 'Erkannt' : 'Unsicher'], suggested: ['var(--warn)', 'Vorschlag'], missing: ['var(--err)', 'Fehlt'], rejected: ['var(--muted)', 'Verworfen'] };
  const [c, l] = map[st] || map.extracted;
  return html`<span title=${l} class="val-state" style=${{ background: c }}></span>`;
};
function fmtVal(fl) {
  if (fl.value == null) return '—';
  if (fl.cur) return fmtMoney(fl.value, fl.cur);
  if (fl.unit) return `${fmtNum(fl.value)} ${fl.unit}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(fl.value))) return fmtDate(fl.value);
  return String(fl.value);
}

/* ---------- sidebar ---------- */
/* Daily work first; what is set up once is folded away. "Prüfen" is a mode of the inbox, and
 * duplicates only show up while there are any. */
const NAV = [
  { id: 'work', items: [['overview', 'Übersicht', 'layout-dashboard'], ['inbox', 'Eingang', 'inbox', 'open'], ['documents', 'Dokumente', 'files'], ['deadlines', 'Fristen', 'calendar-clock'], ['data', 'Datenansichten', 'table-2'], ['duplicates', 'Duplikate', 'copy', 'dup']] },
  { id: 'setup', h: 'Einrichten', icon: 'sliders-horizontal', items: [['schemas', 'Schemas', 'blocks'], ['labels', 'Labels', 'tags'], ['marketplace', 'Marktplatz', 'store'], ['connectors', 'Konnektoren', 'plug']] },
  { id: 'system', items: [['settings', 'Einstellungen', 'settings']] },
];
const NAV_OF = { doc: 'documents', schema: 'schemas', review: 'inbox' };
function Sidebar() {
  const { S, A, route } = useApp();
  const counts = { open: S.open.length, dup: S.dupSets.length };
  const active = NAV_OF[route[0]] ?? route[0];
  const [setupOpen, setSetupOpen] = usePersisted('nav.setup', false);
  const [wsOpen, setWsOpen] = useState(false);
  const [wsLabel, setWsLabel] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => { api('/admin/access').then((a) => setIsAdmin(!!a.isAdministrator)).catch(() => {}); }, []);
  const groups = isAdmin ? NAV.map((g) => (g.id === 'system' ? { ...g, items: [...g.items, ['admin', 'Administration', 'shield']] } : g)) : NAV;
  useEffect(() => { loadWebExtension().then((m) => (m?.workspaceLabel ? m.workspaceLabel({ api, user: S.user, errorText }) : null)).then(setWsLabel).catch(() => {}); }, []);
  return html`<aside class=${'side' + (S.collapsed ? ' collapsed' : '')} aria-label="Hauptnavigation">
    <div class="ws" style=${{ position: 'relative' }}>
      <img class="logo logo-img" src=${BASE + 'favicon.svg'} alt="" aria-hidden="true" />
      <button class="ws-btn" aria-expanded=${wsOpen} onClick=${() => setWsOpen(!wsOpen)}><span><div class="ws-name">${wsLabel || S.user?.name || 'Docuvate'}</div><div class="ws-sub">${S.docs.length} ${S.docs.length === 1 ? 'Dokument' : 'Dokumente'}</div></span><${Icon} n="chevrons-up-down" s=${14} /></button>
      ${wsOpen && html`<div class="menu" style=${{ top: '44px', left: '8px', right: '8px' }} onMouseLeave=${() => setWsOpen(false)}>
        <button onClick=${() => { setWsOpen(false); nav('settings'); }}><${Icon} n="user" s=${14} />Konto und Sicherheit</button>
        <button onClick=${() => { setWsOpen(false); A.signOut(); }}><${Icon} n="log-out" s=${14} />Abmelden</button></div>`}
    </div>
    <div class="side-import"><button class="btn primary" style=${{ width: '100%', justifyContent: 'center' }} onClick=${() => A.setImportOpen(true)} title="Importieren (I)"><${Icon} n="upload" s=${15} /><span class="lbl">Importieren</span></button></div>
    <nav class="nav">
      ${groups.map((g) => { const inside = g.items.some(([id]) => id === active); const shown = !g.h || setupOpen || inside; return html`<${Fragment} key=${g.id}>
        ${g.h ? html`<button class="nav-fold" aria-expanded=${shown} disabled=${inside} title=${S.collapsed ? g.h : undefined} onClick=${() => setSetupOpen(!setupOpen)}><${Icon} n=${g.icon} /><span class="lbl">${g.h}</span><${Icon} n=${shown ? 'chevron-down' : 'chevron-right'} s=${14} /></button>` : null}
        ${shown ? g.items.filter(([id]) => id !== 'duplicates' || counts.dup || active === id).map(([id, label, ic, c]) => html`<a key=${id} href=${BASE + id} class=${[active === id ? 'on' : '', g.h ? 'sub' : ''].join(' ').trim()} title=${S.collapsed ? label : undefined}><${Icon} n=${ic} /><span class="lbl">${label}</span>${c && counts[c] ? html`<span class="cnt num">${counts[c]}</span>` : null}</a>`) : null}</${Fragment}>`; })}
    </nav>
    <div class="side-foot">
      <button class="icon-btn" onClick=${() => A.setCollapsed(!S.collapsed)} aria-label=${S.collapsed ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen'} title="Seitenleiste ( [ )"><${Icon} n=${S.collapsed ? 'panel-left-open' : 'panel-left-close'} /></button>
      <button class="icon-btn" onClick=${() => A.setTheme(S.theme === 'dark' ? 'light' : 'dark')} aria-label="Hell/Dunkel wechseln" title="Hell/Dunkel"><${Icon} n=${S.theme === 'dark' ? 'sun' : 'moon'} /></button>
    </div>
  </aside>`;
}

function Topbar({ crumbs }) {
  const { S, A } = useApp();
  const [actOpen, setActOpen] = useState(false);
  const [accOpen, setAccOpen] = useState(false);
  return html`<header class="top">
    <button class="icon-btn mobile-only" aria-label="Navigation öffnen" onClick=${() => A.setCollapsed(false)}><${Icon} n="menu" /></button>
    <nav class="crumbs" aria-label="Pfad">${crumbs.map((c, i) => html`<${Fragment} key=${i}>${i > 0 && html`<span class="sep">/</span>`}${c.href ? html`<a href=${c.href}>${c.t}</a>` : html`<span>${c.t}</span>`}</${Fragment}>`)}</nav>
    <button class="search-trigger" onClick=${() => A.setPalette(true)}><${Icon} n="search" s=${15} /><span>Suchen, springen …</span><kbd>Ctrl K</kbd></button>
    <div style=${{ position: 'relative' }}>
      <button class="icon-btn" aria-label="Aktivität" aria-expanded=${actOpen} onClick=${() => setActOpen(!actOpen)}><${Icon} n="bell" />${S.jobs.some((j) => j.state === 'failed') && html`<span class="dot"></span>`}</button>
      ${actOpen && html`<div class="menu" style=${{ right: 0, top: '36px', width: '320px', padding: 0 }}>
        <div class="panel-h">Aktivität</div>
        ${S.jobs.map((j) => html`<div key=${j.id} class="job"><span>${j.title}</span><span class="muted">${j.when}</span></div>`)}</div>`}
    </div>
    <div style=${{ position: 'relative' }}>
      <button class="avatar" style=${{ cursor: 'pointer' }} aria-label=${'Konto: ' + (S.user.name || S.user.email)} aria-expanded=${accOpen} onClick=${() => setAccOpen(!accOpen)}>${initials(S.user.name, S.user.email)}</button>
      ${accOpen && html`<div class="menu" style=${{ right: 0, top: '36px', width: '240px' }} onMouseLeave=${() => setAccOpen(false)}>
        <div class="panel-h" style=${{ display: 'grid' }}><b>${S.user.name || S.user.email}</b><span class="muted" style=${{ fontWeight: 400, fontSize: 12 }}>${S.user.email}</span></div>
        <button onClick=${() => { setAccOpen(false); nav('settings/account'); }}><${Icon} n="user" s=${14} />Konto und Sicherheit</button>
        <button onClick=${() => { setAccOpen(false); A.signOut(); }}><${Icon} n="log-out" s=${14} />Abmelden</button></div>`}
    </div>
  </header>`;
}

/* ---------- overview ---------- */
function Overview() {
  const { S, A } = useApp();
  const docs = S.docs;
  const n = (st) => docs.filter((d) => d.state === st).length;
  if (!docs.length) return html`<${Welcome} />`;
  const running = docs.filter((d) => ['processing', 'queued', 'failed'].includes(d.state));
  const recent = [...docs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Übersicht' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>${S.open.length === 0 ? 'Alles erledigt' : S.open.length === 1 ? 'Eine Entscheidung offen' : S.open.length + ' Entscheidungen offen'}</h1><p>${docs.filter((d) => d.schema && ['ready', 'published'].includes(d.state)).length} von ${docs.length} Dokumenten sind vollständig erfasst.</p></div>
      <div class="act">${S.open.some((i) => i.field) ? html`<button class="btn" onClick=${() => nav('review')}><${Icon} n="list-checks" />Werte prüfen</button>` : null}<button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button></div></div>
    <div class="stats">
      <button class="stat" onClick=${() => nav('documents')}><div class="v num">${fmtNum(S.stats?.documentsTotal ?? S.docs.length, 0)}</div><div class="l">Dokumente</div></button>
      <button class="stat" onClick=${() => nav('inbox')}><div class="v num" style=${{ color: 'var(--accent-h)' }}>${S.open.length}</div><div class="l">brauchen eine Entscheidung</div></button>
      ${n('processing') + n('queued') ? html`<button class="stat" onClick=${() => nav('documents/processing')}><div class="v num">${n('processing') + n('queued')}</div><div class="l">werden gerade analysiert</div></button>` : null}
      ${n('failed') ? html`<button class="stat" onClick=${() => nav('inbox/error')}><div class="v num" style=${{ color: 'var(--err)' }}>${n('failed')}</div><div class="l">fehlgeschlagen</div></button>` : null}
    </div>
    <div class="ov">
      <section class="panel"><div class="panel-h"><${Icon} n="inbox" />Als Nächstes<span class="r"><a href=${BASE + 'inbox'}>Alle im Eingang</a></span></div>
        ${S.open.length ? S.open.slice(0, 7).map((it) => html`<${TaskRow} key=${it.id} it=${it} />`) : html`<div class="empty" style=${{ padding: 24 }}><p>Es wartet nichts auf Sie. Neue Dokumente erscheinen hier, sobald etwas zu entscheiden ist.</p></div>`}</section>
      <div style=${{ display: 'grid', gap: '14px', alignContent: 'start' }}>
        ${running.length ? html`<section class="panel"><div class="panel-h"><${Icon} n="loader" />Verarbeitung</div>
          ${running.map((d) => html`<${JobRow} key=${d.id} d=${d} />`)}</section>` : null}
        <section class="panel"><div class="panel-h"><${Icon} n="history" />Zuletzt</div>
          ${recent.map((d) => html`<a key=${d.id} href=${BASE + 'doc/' + d.id} class="task" style=${{ textDecoration: 'none', color: 'inherit' }}><${Icon} n="file-text" c="var(--muted)" /><div><div class="tt" style=${{ fontWeight: 500 }}>${d.title}</div><div class="td">${d.from} · ${fmtDate(d.date)}</div></div><${Badge} state=${d.state} /></a>`)}</section>
      </div>
    </div>
  </div></div></${Fragment}>`;
}
/* First visit: the three steps that lead to the first usable data. */
function Welcome() {
  const { A } = useApp();
  const steps = [
    ['Dokumente importieren', 'PDF, Fotos, Scans oder Office-Dateien. Docuvate liest den Text und erkennt die Dokumentart.', html`<button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button>`],
    ['Vorschläge bestätigen', 'Was Docuvate nicht sicher weiß, fragt es im Eingang. Alles andere müssen Sie nicht ansehen.', null],
    ['Daten nutzen', 'Beträge, Fristen und Vertragsdaten stehen als Tabelle, Kalender und Export bereit.', null],
  ];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Übersicht' }]} /><div class="content"><div class="pad" style=${{ maxWidth: 720 }}>
    <div class="ph"><div><h1>Willkommen bei Docuvate</h1><p>In drei Schritten vom Dokument zu Ihren Daten.</p></div></div>
    <ol class="steps">${steps.map(([title, text, action], i) => html`<li key=${title}><span class="num" aria-hidden="true">${i + 1}</span><div><b>${title}</b><p>${text}</p>${action}</div></li>`)}</ol>
  </div></div></${Fragment}>`;
}
const TONE = { err: ['var(--err-soft)', 'var(--err)'], warn: ['var(--warn-soft)', 'var(--warn)'], acc: ['var(--accent-soft)', 'var(--accent-h)'], info: ['var(--info-soft)', 'var(--info)'] };
function TaskRow({ it }) {
  const { A } = useApp();
  const [bg, fg] = TONE[it.tone];
  const go = () => { if (it.field) nav('review/' + it.id.replace(':', '~')); else if (it.kind === 'error') A.retry(it.doc.id); else if (it.kind === 'duplicate') nav('duplicates'); else nav('doc/' + it.doc.id); };
  const action = { error: 'Erneut versuchen', duplicate: 'Vergleichen', classify: 'Zuordnen', missing: 'Ergänzen', uncertain: 'Prüfen' }[it.kind];
  return html`<div class="task"><div class="ti" style=${{ background: bg, color: fg }}><${Icon} n=${it.icon} /></div>
    <div><div class="tt">${it.title}</div><div class="td">${it.detail}</div></div>
    <button class="btn sm" onClick=${go}>${action}</button></div>`;
}
function JobRow({ d }) {
  const { A } = useApp();
  const stage = d.state === 'queued' ? -1 : d.state === 'failed' ? 1 : d.stage ?? 2;
  return html`<div class="job"><a href=${BASE + 'doc/' + d.id} style=${{ color: 'inherit', textDecoration: 'none', fontWeight: 500 }}>${d.title}</a>
    <span>${d.state === 'failed' ? html`<button class="btn sm" onClick=${() => A.retry(d.id)}>Erneut versuchen</button>` : html`<span class="muted">${d.state === 'queued' ? 'wartet' : STAGES[stage]}</span>`}</span>
    <div class="stages" aria-label=${'Stufe ' + (stage + 1) + ' von ' + STAGES.length}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${d.state === 'failed' && i === stage ? 'fail' : i < stage ? 'done' : i === stage && d.state === 'processing' ? 'run' : ''}></span>`)}</div></div>`;
}

/* ---------- inbox ---------- */
const KINDS = [['all', 'Alle'], ['uncertain', 'Unsichere Werte'], ['missing', 'Fehlende Pflichtangaben'], ['classify', 'Nicht klassifiziert'], ['duplicate', 'Duplikate'], ['error', 'Fehler'], ['publish', 'Zur Veröffentlichung']];
function Inbox({ sub }) {
  const { S } = useApp();
  const [kind, setKind] = useState(sub || 'all');
  const pub = S.docs.filter((d) => d.state === 'ready' && d.schema).map((d) => ({ id: d.id + ':pub', doc: d, kind: 'publish', title: 'Veröffentlichen', detail: `${d.title} · alle Pflichtfelder bestätigt`, icon: 'send', tone: 'info' }));
  const all = [...S.open, ...pub];
  const items = kind === 'all' ? all : all.filter((i) => i.kind === kind);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Eingang</h1><p>Alles, was Sie entscheiden müssen. „Werte prüfen“ zeigt Ihnen unsichere und fehlende Werte nacheinander, direkt neben dem Dokument.</p></div>
      <div class="act"><button class="btn primary" disabled=${!S.open.some((i) => i.field)} onClick=${() => nav('review')}><${Icon} n="list-checks" />Werte prüfen</button></div></div>
    <div class="filterbar" style=${{ padding: '0 0 10px', border: 0 }}>${KINDS.map(([id, l]) => { const c = id === 'all' ? all.length : all.filter((i) => i.kind === id).length; return html`<button key=${id} class=${'chip' + (kind === id ? ' on' : '')} onClick=${() => setKind(id)}>${l} <span class="num">${c}</span></button>`; })}</div>
    <section class="panel">${items.length ? items.map((it) => html`<${InboxRow} key=${it.id} it=${it} />`) : html`<div class="empty"><div class="ico"><${Icon} n="check-check" s=${22} /></div><h3>Nichts offen</h3><p>In dieser Kategorie wartet keine Entscheidung.</p><button class="btn" onClick=${() => setKind('all')}>Alle Kategorien zeigen</button></div>`}</section>
  </div></div></${Fragment}>`;
}
function InboxRow({ it }) {
  const { A } = useApp();
  if (it.kind === 'publish') { const [bg, fg] = TONE.info; return html`<div class="task"><div class="ti" style=${{ background: bg, color: fg }}><${Icon} n="send" /></div><div><div class="tt">${it.title}: ${it.doc.title}</div><div class="td">${it.detail}</div></div><span style=${{ display: 'flex', gap: 6 }}><button class="btn sm ghost" onClick=${() => nav('doc/' + it.doc.id)}>Ansehen</button><button class="btn sm" onClick=${() => A.publish(it.doc.id)}>Revision veröffentlichen</button></span></div>`; }
  return html`<${TaskRow} it=${it} />`;
}

/* ---------- command palette & search ---------- */
function Palette() {
  const { S, A } = useApp();
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [hits, setHits] = useState([]);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const ql = q.trim().toLowerCase();
  const cmds = [['Importieren', 'upload', () => A.setImportOpen(true)], ['Werte prüfen', 'list-checks', () => nav('review')], ['Neues Schema', 'blocks', () => nav('schemas/new')], ['Datenansichten', 'table-2', () => nav('data')], ['Thema wechseln', 'sun-moon', () => A.setTheme(S.theme === 'dark' ? 'light' : 'dark')], ['Einstellungen', 'settings', () => nav('settings')]];
  // Documents, values and labels come from the hybrid search of the API (full text, fields, semantics).
  useEffect(() => {
    if (ql.length < 2) { setHits([]); return undefined; }
    let alive = true;
    const t = setTimeout(() => { api(`/search?q=${encodeURIComponent(q.trim())}&limit=8`).then((r) => alive && setHits(r.groups ?? [])).catch(() => alive && setHits([])); }, 180);
    return () => { alive = false; clearTimeout(t); };
  }, [ql]);
  const res = [];
  cmds.filter(([t]) => !ql || t.toLowerCase().includes(ql)).forEach(([t, ic, run]) => res.push({ t, ic, run, why: 'Befehl' }));
  for (const g of hits) for (const h of g.items) {
    if (h.type === 'document') res.push({ t: h.title || h.filename, ic: 'file-text', run: () => nav('doc/' + h.id), why: h.matchedFieldLabel ? html`${h.matchedFieldLabel}: <b>${h.snippet}</b>` : h.snippet });
    else if (h.type === 'label') res.push({ t: h.name, ic: 'tag', run: () => nav('documents'), why: `Label · ${h.documentCount} Dokumente` });
    else if (h.type === 'folder') res.push({ t: h.name, ic: 'folder', run: () => nav('documents'), why: h.path });
  }
  const shown = res.slice(0, 12);
  function onKey(e) {
    if (e.key === 'ArrowDown') { setI(Math.min(i + 1, shown.length - 1)); e.preventDefault(); }
    if (e.key === 'ArrowUp') { setI(Math.max(i - 1, 0)); e.preventDefault(); }
    if (e.key === 'Enter' && shown[i]) { shown[i].run(); A.setPalette(false); }
  }
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && A.setPalette(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Suche und Befehle">
    <div class="q"><${Icon} n="search" s=${18} /><input ref=${ref} value=${q} placeholder="Dokumente, Werte, Labels, Befehle" onInput=${(e) => { setQ(e.target.value); setI(0); }} onKeyDown=${onKey} aria-label="Suchbegriff" /><kbd class="kbd">Esc</kbd></div>
    <div class="res">${shown.length ? shown.map((r, k) => html`<button key=${k} class=${'pr' + (k === i ? ' on' : '')} onMouseEnter=${() => setI(k)} onClick=${() => { r.run(); A.setPalette(false); }}><${Icon} n=${r.ic} c="var(--muted)" /><span>${r.t}</span><span></span><span class="why">${r.why}</span></button>`) : html`<div class="empty" style=${{ padding: 18 }}><p>Keine Treffer für „${q}“.</p></div>`}</div>
    <div class="status" style=${{ borderTop: '1px solid var(--border-soft)' }}><span class="muted">↑↓ wählen · Enter öffnen</span></div>
  </div></div>`;
}

function ImportDrawer() {
  const { A } = useApp();
  const [drag, setDrag] = useState(false);
  const [folder, setFolder] = useState('all');
  const [busy, setBusy] = useState(false);
  const flat = (ns, depth = 0) => ns.flatMap((n) => [{ id: n.id, name: '\u00a0'.repeat(depth * 3) + n.name }, ...flat(n.children || [], depth + 1)]);
  const run = async (files) => { if (!files.length || busy) return; setBusy(true); await A.importFiles(files, folder); setBusy(false); A.setImportOpen(false); };
  return html`<div class="drawer" role="dialog" aria-label="Importieren"><div class="dh"><${Icon} n="upload" />Importieren<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => A.setImportOpen(false)}><${Icon} n="x" /></button></div>
    <div class="db">
      <label class="empty" style=${{ border: '1.5px dashed ' + (drag ? 'var(--accent)' : 'var(--border)'), borderRadius: 8, cursor: busy ? 'progress' : 'pointer' }} onDragOver=${(e) => { e.preventDefault(); setDrag(true); }} onDragLeave=${() => setDrag(false)} onDrop=${(e) => { e.preventDefault(); setDrag(false); run([...e.dataTransfer.files]); }}>
        <div class="ico"><${Icon} n=${busy ? 'loader' : 'file-up'} s=${22} /></div><h3>${busy ? 'Wird hochgeladen …' : 'Dateien hierher ziehen'}</h3><p>PDF, Bilder (PNG, JPEG, TIFF), Office · mehrere gleichzeitig</p><span class="btn">Dateien auswählen</span>
        <input type="file" multiple hidden disabled=${busy} onChange=${(e) => run([...e.target.files])} /></label>
      <div class="section-t">Ziel</div>
      <div class="kv"><dt>Ordner</dt><dd><select class="input" value=${folder} onChange=${(e) => setFolder(e.target.value)}>${flat(FOLDERS).map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select></dd></div>
      <p class="muted" style=${{ fontSize: 12 }}>Labels und Schema schlägt Docuvate nach der Analyse vor. Laufende Quellen richten Sie unter <a href=${BASE + 'connectors'} onClick=${() => A.setImportOpen(false)}>Konnektoren</a> ein.</p>
    </div></div>`;
}

/* ---------- document library ---------- */
const COLS = [['title', 'Titel'], ['from', 'Absender'], ['schema', 'Schema'], ['labels', 'Labels'], ['date', 'Datum'], ['state', 'Status'], ['total', 'Betrag'], ['pages', 'Seiten']];
function folderMatch(d, fid) {
  if (fid === 'all') return true;
  if (fid === 's-due') return d.fields.some((x) => x.key === 'due' && x.value);
  if (fid === 's-chf') return d.fields.some((x) => x.cur === 'CHF');
  if (fid === 'processing') return ['processing', 'queued'].includes(d.state);
  return d.folder === fid || d.folder.startsWith(fid + '-');
}
function exportDocs(list) {
  downloadCsv('dokumente.csv', ['Titel', 'Datei', 'Absender', 'Schema', 'Labels', 'Datum', 'Status', 'Betrag', 'Währung'], list.map((d) => [d.title, d.file, d.from, SCHEMAS.find((x) => x.id === d.schema)?.name ?? '', d.labels.join(', '), d.date, STATE[d.state]?.label ?? d.state, d.total?.v ?? '', d.total?.cur ?? '']));
}
function Library({ sub }) {
  const { S, A } = useApp();
  const [folder, setFolder] = usePersisted('lib.folder', 'all');
  const [view, setView] = usePersisted('lib.view', 'list');
  const [tree, setTree] = usePersisted('lib.tree', true);
  const [cols, setCols] = usePersisted('lib.cols', ['title', 'from', 'schema', 'date', 'state', 'total']);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState([]);
  const [sort, setSort] = useState(['date', -1]);
  const [sel, setSel] = useState([]);
  const [focus, setFocus] = useState(null);
  const [colMenu, setColMenu] = useState(false);
  const [drop, setDrop] = useState(false);
  const [addFilter, setAddFilter] = useState(false);
  useEffect(() => { if (sub === 'processing') setFolder('processing'); }, [sub]);
  const docs = useMemo(() => {
    let r = S.docs.filter((d) => folderMatch(d, folder));
    if (q) r = r.filter((d) => (d.title + d.from + d.file).toLowerCase().includes(q.toLowerCase()));
    for (const fl of filters) r = r.filter(fl.test);
    const [k, dir] = sort;
    const v = (d) => k === 'total' ? (d.fields.find((x) => x.key === 'total' || x.key === 'amount')?.value ?? -1) : String(d[k] ?? '');
    return [...r].sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * dir);
  }, [S.docs, folder, q, filters, sort]);
  const focused = S.docs.find((d) => d.id === focus);
  const month = new Date().toISOString().slice(0, 7);
  const FILTERS = [
    { id: 'st-review', l: 'Status: Prüfung nötig', test: (d) => d.state === 'review' },
    { id: 'st-failed', l: 'Status: Fehlgeschlagen', test: (d) => d.state === 'failed' },
    { id: 'no-schema', l: 'Ohne Schema', test: (d) => !d.schema },
    ...S.schemas.filter((x) => x.active).map((x) => ({ id: 'sch-' + x.id, l: 'Schema: ' + x.name, test: (d) => d.schema === x.id })),
    ...LABELS.map((n) => ({ id: 'lbl-' + n, l: 'Label: ' + n, test: (d) => d.labels.includes(n) })),
    { id: 'amt', l: 'Betrag > 1.000', test: (d) => (d.fields.find((x) => x.cur)?.value ?? 0) > 1000 },
    { id: 'date', l: 'Datum: dieser Monat', test: (d) => d.date.startsWith(month) },
  ];
  const [newFolder, setNewFolder] = useState(null);
  const toggleSel = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const allOn = docs.length > 0 && docs.every((d) => sel.includes(d.id));
  const cell = (d, k) => {
    if (k === 'title') return html`<a href=${BASE + 'doc/' + d.id} style=${{ color: 'var(--text)', fontWeight: 550, textDecoration: 'none' }} onClick=${(e) => e.stopPropagation()}>${d.title}</a>`;
    if (k === 'schema') return d.schema ? SCHEMAS.find((s) => s.id === d.schema)?.name ?? '—' : html`<span class="muted">—</span>`;
    if (k === 'labels') return d.labels.map((l) => html`<span key=${l} class="chip" style=${{ marginRight: 4 }}>${l}</span>`);
    if (k === 'date') return html`<span class="num">${fmtDate(d.date)}</span>`;
    if (k === 'state') return html`<${Badge} state=${d.state} />`;
    if (k === 'total') { const fl = d.fields.find((x) => x.cur); return fl ? html`<span class="num">${fmtMoney(fl.value, fl.cur)}</span>` : html`<span class="muted">—</span>`; }
    return d[k];
  };
  const folderName = [...FOLDERS, ...FOLDERS.flatMap((x) => x.children || []), ...SMART, { id: 'processing', name: 'In Verarbeitung' }].find((x) => x.id === folder)?.name;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Dokumente', href: BASE + 'documents' }, { t: folderName }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="lib">
    ${tree ? html`<aside class="tree" aria-label="Ordner">
      ${FOLDERS.map((fo) => html`<${Fragment} key=${fo.id}><button class=${'node' + (folder === fo.id ? ' on' : '')} onClick=${() => setFolder(fo.id)}><${Icon} n=${fo.icon} s=${15} />${fo.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, fo.id)).length}</span></button>
        ${(fo.children || []).map((c) => html`<button key=${c.id} class=${'node' + (folder === c.id ? ' on' : '')} style=${{ paddingLeft: 30 }} onClick=${() => setFolder(c.id)}>${c.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, c.id)).length}</span></button>`)}</${Fragment}>`)}
      ${newFolder === null ? html`<button class="node" style=${{ color: 'var(--muted)' }} onClick=${() => setNewFolder('')}><${Icon} n="folder-plus" s=${15} />Neuer Ordner</button>`
        : html`<form style=${{ padding: '2px 6px' }} onSubmit=${async (e) => { e.preventDefault(); const n = newFolder.trim(); if (n) { const id = await A.createFolder(n, folder === 'all' || folder === 'processing' ? null : folder); if (id) setFolder(id); } setNewFolder(null); }}><input class="input" autoFocus aria-label="Name des neuen Ordners" placeholder="Ordnername, Enter" value=${newFolder} onInput=${(e) => setNewFolder(e.target.value)} onBlur=${() => !newFolder.trim() && setNewFolder(null)} onKeyDown=${(e) => e.key === 'Escape' && setNewFolder(null)} /></form>`}
      ${SMART.length ? html`<div class="section-t" style=${{ padding: '0 8px' }}>Intelligente Ordner</div>` : null}
      ${SMART.map((s) => html`<button key=${s.id} class=${'node' + (folder === s.id ? ' on' : '')} onClick=${() => setFolder(s.id)}><${Icon} n=${s.icon} s=${15} />${s.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, s.id)).length}</span></button>`)}
      <div class="section-t" style=${{ padding: '0 8px' }}>Schnellfilter</div>
      <button class="node" onClick=${() => { setFolder('all'); setFilters([FILTERS[0]]); }}><${Icon} n="bookmark" s=${15} />Zu prüfen</button>
      <button class="node" onClick=${() => { setFolder('all'); setFilters([FILTERS[1]]); }}><${Icon} n="bookmark" s=${15} />Fehlgeschlagen</button>
    </aside>` : html`<span></span>`}
    <div class="libmain">
      <div class="cmdbar">
        <button class="icon-btn" aria-pressed=${tree} onClick=${() => setTree(!tree)} aria-label="Ordnerbereich ein/aus" title="Ordnerbereich"><${Icon} n="panel-left" /></button>
        <div style=${{ position: 'relative', width: 260 }}><input class="input" style=${{ paddingLeft: 28 }} placeholder=${'In „' + folderName + '“ suchen'} value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="In diesem Ordner suchen" /><span style=${{ position: 'absolute', left: 8, top: 6, color: 'var(--muted)' }}><${Icon} n="search" s=${15} /></span></div>
        <div style=${{ position: 'relative' }}><button class="btn" aria-expanded=${addFilter} onClick=${() => setAddFilter(!addFilter)}><${Icon} n="list-filter" />Filter</button>
          ${addFilter && html`<div class="menu" style=${{ top: 32, left: 0 }}>${FILTERS.filter((x) => !filters.find((y) => y.id === x.id)).map((x) => html`<button key=${x.id} onClick=${() => { setFilters([...filters, x]); setAddFilter(false); }}>${x.l}</button>`)}</div>`}</div>
        <select class="input" style=${{ width: 150 }} value=${sort.join(':')} onChange=${(e) => { const [k, d] = e.target.value.split(':'); setSort([k, Number(d)]); }} aria-label="Sortierung">
          <option value="date:-1">Neueste zuerst</option><option value="date:1">Älteste zuerst</option><option value="title:1">Titel A–Z</option><option value="total:-1">Betrag absteigend</option></select>
        <span class="grow"></span>
        <span class="muted num">${docs.length} ${docs.length === 1 ? 'Dokument' : 'Dokumente'}</span>
        <div style=${{ position: 'relative' }}><button class="btn" aria-expanded=${colMenu} onClick=${() => setColMenu(!colMenu)}><${Icon} n="ellipsis" />Ansicht</button>
          ${colMenu && html`<div class="menu" style=${{ right: 0, top: 32, minWidth: 190 }} onMouseLeave=${() => setColMenu(false)}>
            ${[['list', 'list', 'Liste'], ['gallery', 'layout-grid', 'Galerie']].map(([id, ic, l]) => html`<button key=${id} aria-pressed=${(view === 'gallery' ? 'gallery' : 'list') === id} onClick=${() => setView(id)}><${Icon} n=${ic} s=${14} />${l}${(view === 'gallery' ? 'gallery' : 'list') === id ? html`<span style=${{ marginLeft: 'auto', display: 'inline-flex' }}><${Icon} n="check" s=${14} /></span>` : null}</button>`)}
            <div class="menu-h">Spalten</div>
            ${COLS.map(([k, l]) => html`<button key=${k} onClick=${() => setCols(cols.includes(k) ? cols.filter((x) => x !== k) : [...cols, k])} disabled=${k === 'title'}><${Icon} n=${cols.includes(k) ? 'square-check' : 'square'} s=${14} />${l}</button>`)}
            <div class="menu-h">Liste</div>
            <button onClick=${() => { setColMenu(false); exportDocs(docs); }}><${Icon} n="download" s=${14} />Als CSV exportieren</button></div>`}</div>
      </div>
      ${filters.length ? html`<div class="filterbar">${filters.map((x) => html`<span key=${x.id} class="chip on">${x.l}<button aria-label="Filter entfernen" style=${{ border: 0, background: 'none', color: 'inherit', padding: 0, display: 'inline-flex' }} onClick=${() => setFilters(filters.filter((y) => y !== x))}><${Icon} n="x" s=${12} /></button></span>`)}<button class="btn sm ghost" onClick=${() => setFilters([])}>Zurücksetzen</button></div>` : null}
      ${sel.length ? html`<div class="batch"><b class="num">${sel.length} ausgewählt</b><select class="input" style=${{ width: 150, height: 28 }} aria-label="Label vergeben" value="" onChange=${async (e) => { const n = e.target.value; if (!n) return; for (const id of sel) { const d = S.docs.find((x) => x.id === id); if (d && !d.labels.includes(n)) await A.setLabels(id, [...d.labels, n]); } A.toast(`Label „${n}“ vergeben.`); }}><option value="">Label vergeben …</option>${LABELS.map((n) => html`<option key=${n} value=${n}>${n}</option>`)}</select><select class="input" style=${{ width: 160, height: 28 }} aria-label="Verschieben" value="" onChange=${async (e) => { const f = e.target.value; if (!f) return; await A.moveDocs(sel, f); setSel([]); }}><option value="">Verschieben nach …</option>${FOLDERS.map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select><button class="btn sm" onClick=${() => { sel.forEach((id) => A.retry(id)); setSel([]); }}><${Icon} n="refresh-cw" s=${14} />Neu analysieren</button><button class="btn sm" onClick=${() => exportDocs(S.docs.filter((d) => sel.includes(d.id)))}><${Icon} n="download" s=${14} />Export</button><button class="btn sm danger" onClick=${() => { A.deleteDocs(sel); setSel([]); }}><${Icon} n="trash-2" s=${14} />Löschen</button><button class="btn sm ghost" style=${{ marginLeft: 'auto' }} onClick=${() => setSel([])}>Auswahl aufheben</button></div>` : null}
      <div class=${'libbody' + (drop ? ' drop' : '')} onDragOver=${(e) => { if (![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); setDrop(true); }} onDragLeave=${(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrop(false); }} onDrop=${(e) => { const files = [...e.dataTransfer.files]; if (!files.length) return; e.preventDefault(); setDrop(false); A.importFiles(files, folder === 'processing' ? 'all' : folder); }}>
        ${docs.length === 0 ? html`<div class="empty"><div class="ico"><${Icon} n=${q || filters.length ? 'search-x' : 'folder-open'} s=${22} /></div>${q || filters.length ? html`<h3>Keine Treffer</h3><p>Kein Dokument in „${folderName}“ passt zu Suche und Filtern.</p><button class="btn" onClick=${() => { setQ(''); setFilters([]); }}>Suche und Filter zurücksetzen</button>` : S.docs.length ? html`<h3>Dieser Ordner ist leer</h3><p>Ziehen Sie Dateien hierher. Vorhandene Dokumente verschieben Sie so: „Alle Dokumente“ öffnen, Dokumente ankreuzen, „Verschieben nach …“ wählen.</p><span style=${{ display: 'flex', gap: 6 }}><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button><button class="btn" onClick=${() => setFolder('all')}>Alle Dokumente öffnen</button></span>` : html`<h3>Noch keine Dokumente</h3><p>Ziehen Sie Dateien hierher oder wählen Sie sie aus.</p><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button>`}</div>`
        : view === 'gallery' ? html`<div class="gal">${docs.map((d) => html`<button key=${d.id} class=${'card' + (sel.includes(d.id) ? ' sel' : '')} onClick=${(e) => (e.ctrlKey || e.metaKey ? toggleSel(d.id) : setFocus(d.id))} onDblClick=${() => nav('doc/' + d.id)}><div class="thumb"><i class="h"></i><i></i><i style=${{ width: '80%' }}></i><i></i><i style=${{ width: '60%' }}></i></div><div style=${{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${d.title}</div><${Badge} state=${d.state} /></button>`)}</div>`
        : html`<table class="grid"><thead><tr><th style=${{ width: 32 }}><input type="checkbox" class="cb" aria-label="Alle auswählen" checked=${allOn} onChange=${() => setSel(allOn ? [] : docs.map((d) => d.id))} /></th>${COLS.filter(([k]) => cols.includes(k)).map(([k, l]) => html`<th key=${k} class=${k === 'total' ? 'r' : ''}><button style=${{ border: 0, background: 'none', padding: 0, font: 'inherit', color: 'inherit', display: 'inline-flex', gap: 4, alignItems: 'center' }} onClick=${() => setSort([k, sort[0] === k ? -sort[1] : 1])}>${l}${sort[0] === k && html`<${Icon} n=${sort[1] > 0 ? 'arrow-up' : 'arrow-down'} s=${12} />`}</button></th>`)}</tr></thead>
          <tbody>${docs.map((d) => html`<tr key=${d.id} class=${sel.includes(d.id) || focus === d.id ? 'sel' : ''} onClick=${() => setFocus(d.id)} onDblClick=${() => nav('doc/' + d.id)} style=${{ cursor: 'default' }}><td onClick=${(e) => e.stopPropagation()}><input type="checkbox" class="cb" aria-label=${'Auswählen: ' + d.title} checked=${sel.includes(d.id)} onChange=${() => toggleSel(d.id)} /></td>${COLS.filter(([k]) => cols.includes(k)).map(([k]) => html`<td key=${k} class=${k === 'total' ? 'r' : ''}>${cell(d, k)}</td>`)}</tr>`)}</tbody></table>`}
      </div>
    </div>
    ${focused ? html`<${DocInspector} d=${focused} onClose=${() => setFocus(null)} />` : html`<span></span>`}
  </div></div></${Fragment}>`;
}
function DocInspector({ d, onClose }) {
  return html`<aside class="insp" aria-label="Dokument">
    <div style=${{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}><b style=${{ flex: 1, fontSize: 14 }}>${d.title}</b><button class="icon-btn" onClick=${onClose} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div class="thumb" style=${{ marginBottom: 12, maxHeight: 220, aspectRatio: 'auto', height: 180 }}><i class="h"></i><i></i><i style=${{ width: '70%' }}></i><i></i><i></i><i style=${{ width: '40%' }}></i></div>
    <div style=${{ display: 'flex', gap: 6, marginBottom: 12 }}><a class="btn primary" href=${BASE + 'doc/' + d.id}><${Icon} n="square-pen" />Öffnen</a><${Badge} state=${d.state} /></div>
    <dl class="kv"><dt>Absender</dt><dd>${d.from}</dd><dt>Schema</dt><dd>${d.schema ? SCHEMAS.find((s) => s.id === d.schema)?.name ?? '—' : '—'}</dd><dt>Datum</dt><dd>${fmtDate(d.date)}</dd><dt>Datei</dt><dd class="muted" style=${{ overflowWrap: 'anywhere' }}>${d.file} · ${d.pages} S. · ${d.size}</dd></dl>
    ${d.fields.length ? html`<div class="section-t">Strukturierte Daten</div><dl class="kv">${d.fields.map((fl) => html`<${Fragment} key=${fl.key}><dt>${fl.label}</dt><dd><${ValState} st=${fl.st} conf=${fl.conf} />${fmtVal(fl)}</dd></${Fragment}>`)}</dl>` : null}
    ${d.note ? html`<div class="reason" style=${{ marginTop: 12 }}><${Icon} n="info" />${d.note}</div>` : null}
  </aside>`;
}

/* ---------- review workspace ---------- */
function Review({ sub }) {
  const { S, A } = useApp();
  const queue = useMemo(() => S.reviewQueue, [S.reviewQueue]);
  const startId = sub ? sub.replace('~', ':') : null;
  const [idx, setIdx] = useState(() => Math.max(0, queue.findIndex((x) => x.id === startId)));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const item = queue[idx];
  const doc = item && S.docs.find((d) => d.id === item.docId);
  const fl = doc && doc.fields.find((x) => x.key === item.key);
  const done = (it) => { const d = S.docs.find((x) => x.id === it.docId); const v = d.fields.find((x) => x.key === it.key); return ['confirmed', 'corrected', 'rejected'].includes(v.st) || (v.st === 'missing' && v.notPresent); };
  const nextOpen = (from) => { for (let k = 1; k <= queue.length; k++) { const j = (from + k) % queue.length; if (!done(queue[j])) return j; } return from; };
  const decide = (kind, value) => { A.decide(item.docId, item.key, kind, value); setEditing(false); setIdx(nextOpen(idx)); };
  useEffect(() => {
    function onKey(e) {
      if (!item || e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === 'enter' || k === 'a') { if (fl.value != null) decide('confirm'); e.preventDefault(); }
      else if (k === 'e') { setDraft(fl.value ?? ''); setEditing(true); e.preventDefault(); }
      else if (k === 'x') { decide('reject'); e.preventDefault(); }
      else if (k === 'n') { decide('absent'); e.preventDefault(); }
      else if (k === 'j' || k === 'arrowdown') { setIdx(Math.min(idx + 1, queue.length - 1)); setEditing(false); }
      else if (k === 'k' || k === 'arrowup') { setIdx(Math.max(idx - 1, 0)); setEditing(false); }
      else if (k === 's') { setIdx(nextOpen(idx)); setEditing(false); }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });
  const left = queue.filter((x) => !done(x)).length;
  if (!item) return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang', href: BASE + 'inbox' }, { t: 'Werte prüfen' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="check-check" s=${22} /></div><h3>Alles geprüft</h3><p>Es gibt keine unsicheren oder fehlenden Werte.</p><button class="btn" onClick=${() => nav('inbox')}>Zum Eingang</button></div></div></${Fragment}>`;
  const reason = fl.st === 'missing' ? 'Pflichtfeld laut Schema, im Dokument nicht gefunden.' : fl.alt ? `Zwei plausible Kandidaten; der zweite liegt ${pct(fl.alt[0].c)} dahinter.` : `Konfidenz ${pct(fl.conf)} liegt unter der Schwelle des Schemas (85 %).`;
  const schemaField = SCHEMAS.find((s) => s.id === doc.schema)?.fields.find((x) => x.id === fl.key);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang', href: BASE + 'inbox' }, { t: `Werte prüfen: ${left} offen` }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="rv">
    <nav class="queue" aria-label="Prüfwarteschlange">${queue.map((it, k) => { const d = S.docs.find((x) => x.id === it.docId); const v = d.fields.find((x) => x.key === it.key); return html`<button key=${it.id} class=${'qi' + (k === idx ? ' on' : '') + (done(it) ? ' done' : '')} onClick=${() => { setIdx(k); setEditing(false); }}><${Icon} n=${done(it) ? 'circle-check' : v.st === 'missing' ? 'circle-dashed' : 'circle-help'} c=${done(it) ? 'var(--ok)' : 'var(--accent-h)'} /><span style=${{ fontWeight: 600 }}>${v.label}</span><span></span><span class="muted" style=${{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${d.title}</span></button>`; })}</nav>
    <div class="viewer" style=${{ padding: 18 }}><${MiniPage} doc=${doc} highlight=${fl.key} /></div>
    <section class="decide" aria-label="Entscheidung">
      <div><div class="muted" style=${{ fontSize: 12 }}>${doc.title} · ${SCHEMAS.find((s) => s.id === doc.schema)?.name}</div>
        <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}><b style=${{ fontSize: 15 }}>${fl.label}</b>${schemaField?.required ? html`<span class="badge b-neutral">Pflicht</span>` : html`<span class="badge b-neutral">Optional</span>`}<span class="muted" style=${{ marginLeft: 'auto' }}>${typeOf(schemaField?.type).label}</span></div></div>
      <div class="reason"><${Icon} n="circle-alert" c="var(--warn)" /><span>${reason}</span></div>
      ${editing ? html`<form onSubmit=${(e) => { e.preventDefault(); decide('correct', draft); }}><label class="muted" style=${{ fontSize: 12 }} for="rv-in">Richtiger Wert</label><input id="rv-in" class="input" style=${{ height: 34, fontSize: 15, marginTop: 4 }} value=${draft} onInput=${(e) => setDraft(e.target.value)} autoFocus onKeyDown=${(e) => e.key === 'Escape' && setEditing(false)} /><div style=${{ display: 'flex', gap: 6, marginTop: 8 }}><button class="btn primary" type="submit">Korrektur speichern</button><button class="btn ghost" type="button" onClick=${() => setEditing(false)}>Abbrechen</button></div></form>`
      : html`<div><div class="muted" style=${{ fontSize: 12 }}>Vorschlag</div><div class="bigval num">${fmtVal(fl)}</div>${fl.st !== 'missing' && html`<span class=${'badge ' + confTone(fl.conf)}>Konfidenz ${pct(fl.conf)}</span>`}</div>`}
      ${fl.st !== 'missing' && fl.raw ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Im Dokument gelesen</div><div class="crop"><mark>${fl.raw}</mark></div></div>` : null}
      ${fl.alt ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Andere Kandidaten</div>${fl.alt.map((a) => html`<button key=${a.v} class="cand" onClick=${() => decide('correct', a.v)}><b class="num">${fmtVal({ ...fl, value: a.v })}</b><span class="muted" style=${{ fontSize: 12 }}>${a.why}</span><span class="c num">${pct(a.c)}</span></button>`)}</div>` : null}
      <div class="actions">
        <button class="btn primary" disabled=${fl.value == null} onClick=${() => decide('confirm')}><${Icon} n="check" />Bestätigen<kbd class="kbd">Enter</kbd></button>
        <button class="btn" onClick=${() => { setDraft(fl.value ?? ''); setEditing(true); }}><${Icon} n="pencil" />Korrigieren<kbd class="kbd">E</kbd></button>
        <button class="btn" disabled=${fl.value == null} onClick=${() => decide('reject')}><${Icon} n="circle-slash" />Verwerfen<kbd class="kbd">X</kbd></button>
        <button class="btn" onClick=${() => decide('absent')}><${Icon} n="circle-off" />Nicht vorhanden<kbd class="kbd">N</kbd></button>
        <button class="btn ghost" onClick=${() => setIdx(nextOpen(idx))}><${Icon} n="skip-forward" />Überspringen<kbd class="kbd">S</kbd></button>
        <a class="btn ghost" href=${BASE + 'doc/' + doc.id + '/' + fl.key}><${Icon} n="square-pen" />Im Editor öffnen</a>
      </div>
      <div class="muted" style=${{ fontSize: 12, display: 'flex', justifyContent: 'space-between' }}><span>J/K oder ↑↓: vorheriger/nächster</span><span class="num">${idx + 1} / ${queue.length}</span></div>
      ${(() => { const safe = S.docs.flatMap((d) => d.fields.filter((x) => x.st === 'extracted' && x.conf >= 0.9).map((x) => [d.id, x.key])); return safe.length ? html`<div class="panel" style=${{ padding: 10 }}><div style=${{ fontWeight: 600 }}>${safe.length === 1 ? "Ein Wert" : safe.length + " Werte"} über 90 % Konfidenz</div><div class="muted" style=${{ fontSize: 12, margin: '2px 0 8px' }}>Die Schwelle ist je Feld im Schema kalibriert. Nur diese dürfen gesammelt bestätigt werden.</div><button class="btn sm" onClick=${() => A.confirmSafe(safe)}><${Icon} n="check-check" s=${14} />Gesammelt bestätigen</button></div>` : null; })()}
    </section>
  </div></div></${Fragment}>`;
}
/* The real page that holds a field value, with the value outlined. */
function MiniPage({ doc, highlight }) {
  const [pg, setPg] = useState(1);
  const src = useDocumentSource(doc, pg);
  const box = src.objs.find((o) => o.type === 'field' && o.key === highlight);
  useEffect(() => { if (box && box.page !== pg) setPg(box.page); }, [box?.page]);
  return html`<div class="sheet" style=${{ width: 560, height: 560 * (src.img?.ratio || 1.414) }}>
    ${src.img ? html`<img class="pg-img" src=${src.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<${PageWait} doc=${doc} status=${src.status} />`}
    ${box && box.page === pg ? html`<div class="ann sel" style=${{ left: box.x * 100 + '%', top: box.y * 100 + '%', width: box.w * 100 + '%', height: box.h * 100 + '%', borderColor: 'var(--a-field)', background: 'rgba(214,122,80,.18)' }}></div>` : null}
  </div>`;
}

function Duplicates() {
  const { S, A } = useApp();
  const [busy, setBusy] = useState(null);
  const run = async (setId, action) => { setBusy(setId); await A.resolveDup(setId, action); setBusy(null); };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Duplikate' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Duplikate</h1><p>Dokumente mit nahezu gleichem Inhalt oder gleicher Datei. Archivieren behält das neueste Dokument; nichts wird gelöscht.</p></div></div>
    ${S.dupSets.length ? S.dupSets.map((set) => html`<section key=${set.setId} class="panel" style=${{ marginBottom: 12 }}><div class="panel-h"><${Icon} n="copy" />${set.documents.length} Dokumente<span class="r"><span class="badge b-neutral">Ähnlichkeit ${set.similarityPercent} %</span></span></div>
      <div style=${{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(set.documents.length, 3)}, 1fr)`, gap: 1, background: 'var(--border-soft)' }}>${set.documents.map((m) => { const d = S.docs.find((x) => x.id === m.documentId); return html`<div key=${m.documentId} style=${{ background: 'var(--surface)', padding: 12 }}><a href=${BASE + 'doc/' + m.documentId} style=${{ fontWeight: 600, color: 'var(--text)' }}>${m.title || m.filename}</a><div class="muted">${m.filename}</div><div class="muted num" style=${{ fontSize: 12 }}>Importiert ${fmtDate(m.createdAt.slice(0, 10))}${d?.size ? ' · ' + d.size : ''}</div></div>`; })}</div>
      <div style=${{ display: 'flex', gap: 6, padding: 10 }}><button class="btn primary" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'archive')}>Neuestes behalten, andere archivieren</button><button class="btn" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'dismiss')}>Kein Duplikat</button></div></section>`)
    : html`<div class="empty"><div class="ico"><${Icon} n="copy-check" s=${22} /></div><h3>Keine offenen Duplikate</h3><p>Neue Verdachtsfälle erscheinen hier und im Eingang.</p></div>`}
  </div></div></${Fragment}>`;
}

function LabelsScreen() {
  const { S, A } = useApp();
  const [name, setName] = useState(null);
  const tags = S.tags.filter((t) => !t.isInbox);
  const saveDesc = (t, v) => { if (v.trim() !== (t.description || '')) A.updateLabel(t.id, { description: v.trim() }); };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Labels' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Labels</h1><p>Labels ordnen Dokumente und können Schemas zuweisen. Die Beschreibung sagt Docuvate, wofür ein Label steht; danach lernt es aus Ihren Bestätigungen.</p></div><div class="act"><a class="btn" href=${BASE + 'marketplace/labels'}><${Icon} n="store" />Label-Sets</a>${name === null ? html`<button class="btn" onClick=${() => setName('')}><${Icon} n="plus" />Label</button>` : html`<form style=${{ display: 'flex', gap: 6 }} onSubmit=${async (e) => { e.preventDefault(); if (name.trim()) await A.createLabel(name.trim()); setName(null); }}><input class="input" autoFocus aria-label="Name des neuen Labels" placeholder="Name" value=${name} onInput=${(e) => setName(e.target.value)} onKeyDown=${(e) => e.key === 'Escape' && setName(null)} /><button class="btn primary">Anlegen</button></form>`}</div></div>
    ${tags.length ? html`<section class="panel"><table class="grid"><thead><tr><th>Label</th><th>Bedeutung</th><th class="r">Dokumente</th><th>Weist Schema zu</th></tr></thead><tbody>
      ${tags.map((t) => { const sch = S.schemas.find((x) => x.assign.labels.includes(t.name)); return html`<tr key=${t.id}><td style=${{ whiteSpace: 'nowrap' }}><span class="chip lbl-chip"><${Swatch} c=${t.color} />${t.name}</span></td>
        <td><input class="input lbl-desc" aria-label=${'Bedeutung von ' + t.name} placeholder="Wofür steht das Label? z. B. Rechnungen von Handwerkern" maxlength="500" defaultValue=${t.description || ''} key=${t.id + (t.description || '')} onBlur=${(e) => saveDesc(t, e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') e.target.blur(); }} /></td>
        <td class="r num">${S.docs.filter((d) => d.labels.includes(t.name)).length}</td><td>${sch ? html`<a href=${BASE + 'schema/' + sch.id}>${sch.name}</a>` : html`<span class="muted">—</span>`}</td></tr>`; })}
    </tbody></table></section>` : html`<div class="empty"><div class="ico"><${Icon} n="tags" s=${22} /></div><h3>Noch keine Labels</h3><p>Übernehmen Sie ein fertiges Label-Set, legen Sie ein Label an oder bestätigen Sie Vorschläge im Eingang.</p><a class="btn primary" href=${BASE + 'marketplace/labels'}><${Icon} n="store" />Label-Sets ansehen</a></div>`}</div></div></${Fragment}>`;
}

/* ---------- document editor ---------- */
const PW = 600;
const TYPE_COLOR = { field: 'var(--a-field)', table: 'var(--a-table)', image: 'var(--a-image)', heading: 'var(--a-heading)', text: 'var(--a-text)' };
const TYPE_NAME = { field: 'Feld', table: 'Tabelle', image: 'Bild', heading: 'Überschrift', text: 'Textblock' };

/* The real original and its structure: pages rendered from the stored file, objects from the
 * layout IR plus located field values. One geometry (page-relative 0..1) for render, hit test and
 * editing. */
function useDocumentSource(doc, page) {
  const [src, setSrc] = useState({ status: 'loading', count: doc.pages || 1 });
  const [ir, setIr] = useState(null);
  const [img, setImg] = useState(null);
  const pagesRef = useRef(null);
  // Office files get their page view during the analysis, so a new preview loads the pages again.
  const preview = !!doc.api?.previewAvailable;
  useEffect(() => {
    let alive = true;
    pagesRef.current = null;
    setSrc((s) => ({ ...s, status: 'loading' }));
    loadPages(doc)
      .then((pages) => { if (!alive) return; pagesRef.current = pages; setSrc({ status: 'ready', count: pages.count }); })
      .catch((e) => alive && setSrc((s) => ({ ...s, status: e instanceof NoPreviewError ? 'no-preview' : 'error' })));
    return () => { alive = false; };
  }, [doc.id, preview]);
  // The recognized layout arrives with the analysis; the pages stay on screen.
  const analysed = !['uploaded', 'queued', 'processing'].includes(doc.state);
  useEffect(() => {
    let alive = true;
    loadLayout(doc.id).then((next) => alive && setIr(next));
    return () => { alive = false; };
  }, [doc.id, analysed]);
  const objs = useMemo(() => buildObjects(ir, doc), [ir, doc.fields]);
  useEffect(() => {
    let alive = true;
    const pages = pagesRef.current;
    if (!pages) return undefined;
    pages.page(page).then((p) => alive && setImg(p)).catch(() => alive && setImg(null));
    return () => { alive = false; };
  }, [src.status, page, doc.id]);
  return { ...src, ir, objs, img };
}
const PageWait = ({ doc, status }) => html`<div class="pg-wait">${status === 'loading' || status === 'ready' ? 'Seite wird geladen …' : html`<div style=${{ textAlign: 'center' }}><p style=${{ margin: '0 0 10px' }}>${status === 'no-preview' ? 'Für diese Datei gibt es noch keine Seitenansicht.' : 'Das Original konnte nicht geladen werden.'}</p><a class="btn sm" href=${`/api/v1/documents/${doc.id}/content`} download=${doc.file}><${Icon} n="download" s=${14} />Original herunterladen</a></div>`}</div>`;

function Editor({ docId, focusKey }) {
  const { S, A } = useApp();
  const doc = S.docs.find((d) => d.id === docId);
  const [pg, setPg] = useState(1);
  const source = useDocumentSource(doc, pg);
  const PH = PW * (source.img?.ratio || 1.414);
  const base = { objs: source.objs.filter((o) => o.page === pg), items: pageText(source.ir, pg) };
  // Manual structure: persisted as regions (corrections), never overwritten by analysis.
  const [manual, setManualState] = useState([]);
  const manualRef = useRef([]);
  const setManual = (fn) => setManualState((ms) => { const next = typeof fn === 'function' ? fn(ms) : fn; manualRef.current = next; return next; });
  const [saving, setSaving] = useState(0); // pending region writes; shown in the status bar
  const labelOf = (k) => doc.fields.find((f) => f.key === k)?.label || SCHEMAS.find((x) => x.id === doc.schema)?.fields.find((f) => f.key === k)?.name || k;
  useEffect(() => { let alive = true; loadRegions(doc.id).then((rs) => alive && setManual(rs.map((r) => regionToObject(r, labelOf)).filter(Boolean))).catch(() => alive && A.toast('Manuelle Struktur konnte nicht geladen werden.')); return () => { alive = false; }; }, [doc.id]);
  const [hist, setHist] = useState({ past: [], future: [] });
  // A manual object replaces the recognized one it covers (same field, or the same area).
  const autoObjs = base.objs.filter((a) => !manual.some((m) => (a.type === 'field' ? m.type === 'field' && m.key === a.key : overlap(a, m) > 0.6)));
  const objs = [...autoObjs, ...manual.filter((o) => o.page === pg)];
  const current = (id) => manualRef.current.find((m) => m.id === id);
  async function persist(o) {
    setSaving((n) => n + 1);
    try {
      const r = await saveObject(doc.id, o);
      const next = r ? { ...regionToObject(r, labelOf), id: o.id } : o;
      setManual((ms) => (ms.some((m) => m.id === o.id) ? ms.map((m) => (m.id === o.id ? next : m)) : [...ms, next]));
      if (o.type === 'field') A.reload(doc.id).catch(() => {});
      return next;
    } catch (e) { A.toast('Nicht gespeichert: ' + e.message); throw e; }
    finally { setSaving((n) => n - 1); }
  }
  async function unpersist(o) {
    if (!o) return;
    setSaving((n) => n + 1);
    try { await removeObject(doc.id, o); setManual((ms) => ms.filter((m) => m.id !== o.id)); if (o.type === 'field') A.reload(doc.id).catch(() => {}); }
    catch (e) { A.toast('Nicht gelöscht: ' + e.message); throw e; }
    finally { setSaving((n) => n - 1); }
  }
  // One change of a manual object, undoable; `after` and `before` are full object states.
  const change = (label, before, after) => commit(label, () => persist({ ...after, regionId: current(after.id)?.regionId }), () => persist({ ...before, regionId: current(before.id)?.regionId }));
  // A recognized object becomes manual on its first edit.
  const adopt = (o) => (o.manual ? o : { ...o, id: 'm-' + uid(), manual: true, regionId: undefined });
  const [tab, setTab] = usePersisted('ed.tab', 'home');
  // Reading and confirming values needs no tools; the ribbon and structure view come with "Bearbeiten".
  const [expert, setExpert] = usePersisted('ed.expert', false);
  const [ribbonOpen, setRibbonOpen] = usePersisted('ed.ribbon', true);
  const [leftOpen, setLeftOpen] = usePersisted('ed.left', true);
  const [rightOpen, setRightOpen] = usePersisted('ed.right', true);
  const [lw, setLw] = usePersisted('ed.lw', 230);
  const [rw, setRw] = usePersisted('ed.rw', 320);
  const [zoom, setZoom] = usePersisted('ed.zoom', 100);
  const [rep, setRep] = useState('original');
  const [tool, setTool] = useState('select');
  const [drawType, setDrawType] = useState('table');
  const [showAnn, setShowAnn] = usePersisted('ed.ann', true);
  const [sel, setSel] = useState(() => (focusKey ? 'f-' + focusKey : null));
  const [cell, setCell] = useState(null);
  const [draft, setDraft] = useState(null);
  const [leftTab, setLeftTab] = useState('outline');
  const sheetRef = useRef(null);
  const viewerRef = useRef(null);
  useEffect(() => { if (focusKey) { setSel('f-' + focusKey); setTab('fields'); } }, [focusKey]);
  // First open on a narrow viewer: fit the page width instead of clipping it.
  useEffect(() => { const v = viewerRef.current; if (v && v.clientWidth - 48 < PW * (zoom / 100)) fit('width'); }, []);
  // A value without a place in the document can still be selected and edited.
  const virtualKey = sel?.startsWith('f-') ? sel.slice(2) : null;
  const selObj = objs.find((o) => o.id === sel) ?? (virtualKey && doc.fields.some((x) => x.key === virtualKey) ? { id: sel, type: 'field', key: virtualKey, page: pg, label: labelOf(virtualKey), virtual: true } : undefined);
  const selectField = (key) => { const o = [...manual, ...source.objs].find((x) => x.type === 'field' && x.key === key); if (o && o.page !== pg) setPg(o.page); setSel(o ? o.id : 'f-' + key); setCell(null); };
  const field = selObj?.type === 'field' ? doc.fields.find((x) => x.key === selObj.key) : null;
  const scale = zoom / 100;
  const busy = ['processing', 'queued', 'uploaded'].includes(doc.state);

  const commit = (label, apply, revert) => { apply(); setHist((h) => ({ past: [...h.past, { label, apply, revert }], future: [] })); };
  const undo = () => setHist((h) => { const last = h.past.at(-1); if (!last) return h; last.revert(); A.toast('Rückgängig: ' + last.label); return { past: h.past.slice(0, -1), future: [last, ...h.future] }; });
  const redo = () => setHist((h) => { const nx = h.future[0]; if (!nx) return h; nx.apply(); return { past: [...h.past, nx], future: h.future.slice(1) }; });

  useEffect(() => {
    function onKey(e) {
      if (e.target.closest('input,textarea,select')) return;
      const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); redo(); return; }
      if (mod) return;
      if (k === 'v' || k === 'escape') { setTool('select'); setDraft(null); }
      else if (k === 'b' && expert) setTool('draw');
      else if (k === 'h') setTool('pan');
      else if (k === '[' && expert) setLeftOpen((x) => !x);
      else if (k === ']') setRightOpen((x) => !x);
      else if (k === '+' || k === '=') setZoom((z) => Math.min(300, z + 10));
      else if (k === '-') setZoom((z) => Math.max(40, z - 10));
      else if (field && (k === 'enter' || k === 'a')) { A.decide(doc.id, field.key, 'confirm'); e.preventDefault(); }
      else if (k === 'delete' && selObj && manual.find((o) => o.id === selObj.id)) removeObj(selObj);
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  function removeObj(o) { commit('Bereich löschen', () => unpersist(current(o.id)), () => persist({ ...o, regionId: undefined })); setSel(null); }
  const pt = (e) => { const r = sheetRef.current.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  function onDown(e) {
    if (e.button !== 0) return;
    if (tool === 'pan') { const v = viewerRef.current; const sx = e.clientX, sy = e.clientY, l = v.scrollLeft, t = v.scrollTop; const mv = (ev) => { v.scrollLeft = l - (ev.clientX - sx); v.scrollTop = t - (ev.clientY - sy); }; const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); return; }
    if (tool !== 'draw') { if (e.target === sheetRef.current || e.target.classList.contains('pg-txt')) { setSel(null); setCell(null); } return; }
    const p0 = pt(e); setDraft({ x: p0.x, y: p0.y, w: 0, h: 0 });
    const mv = (ev) => { const p = pt(ev); setDraft({ x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }); };
    const up = (ev) => {
      window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up);
      const p = pt(ev); const r = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) };
      setDraft(null);
      if (r.w < 0.02 || r.h < 0.012) return;
      const snap = (v) => Math.round(v * 200) / 200; // snaps to a 0.5 % grid (text-hull snapping in the product)
      const o = { id: 'm-' + uid(), type: drawType, page: pg, x: snap(r.x), y: snap(r.y), w: snap(r.w), h: snap(r.h), label: TYPE_NAME[drawType] + ' (manuell)', manual: true, ...(drawType === 'table' ? { cols: [0.5], rows: [0.5], roles: { 0: 'header' }, cells: [], head: [], semantic: 'Nicht zugeordnet', borders: 'keine' } : {}), ...(drawType === 'heading' ? { level: 2 } : {}), ...(drawType === 'image' ? { meta: { kind: 'Bild', px: '—', cls: 'nicht klassifiziert', conf: null } } : {}) };
      if (o.type === 'field') setManual((ms) => [...ms, { ...o, pending: true }]); // persisted once a field is chosen
      else commit('Bereich anlegen', () => persist({ ...o, regionId: undefined }), () => unpersist(current(o.id)));
      setSel(o.id); setTool('select');
    };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  }
  // resize a manual object from its corner handle; internal table boundaries stay in table-relative units
  function startResize(e, o) {
    e.stopPropagation(); e.preventDefault(); const before = { ...o };
    let last = o;
    const mv = (ev) => { const p = pt(ev); last = { ...o, w: Math.max(0.03, p.x - o.x), h: Math.max(0.015, p.y - o.y) }; setManual((x) => x.map((y) => (y.id === o.id ? { ...y, w: last.w, h: last.h } : y))); };
    const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); if (last !== o && !o.pending) change('Größe ändern', before, last); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  }
  function tableOp(op) {
    const t = selObj; if (!t || t.type !== 'table') return;
    const cur = { cols: t.cols, rows: t.rows, merges: t.merges || [], roles: t.roles || {} };
    let next = { ...cur };
    if (op === 'addcol') { const at = cell ? (([0, ...cur.cols, 1][cell.c] + [0, ...cur.cols, 1][cell.c + 1]) / 2) : 0.5; next.cols = [...cur.cols, at].sort((a, b) => a - b); }
    if (op === 'addrow') { const at = cell ? (([0, ...cur.rows, 1][cell.r] + [0, ...cur.rows, 1][cell.r + 1]) / 2) : 0.5; next.rows = [...cur.rows, at].sort((a, b) => a - b); }
    if (op === 'delcol' && cell && cur.cols.length) next.cols = cur.cols.filter((_, i) => i !== Math.min(cell.c, cur.cols.length - 1));
    if (op === 'delrow' && cell && cur.rows.length) next.rows = cur.rows.filter((_, i) => i !== Math.min(cell.r, cur.rows.length - 1));
    if (op === 'merge' && cell) next.merges = [...cur.merges, { r: cell.r, c: cell.c, cs: 2 }];
    if (op === 'split' && cell) next.merges = cur.merges.filter((m) => !(m.r === cell.r && m.c === cell.c));
    if (op.startsWith('role:') && cell) next.roles = { ...cur.roles, [cell.r]: op.slice(5) };
    const label = { addcol: 'Spaltengrenze', addrow: 'Zeilengrenze', delcol: 'Spaltengrenze löschen', delrow: 'Zeilengrenze löschen', merge: 'Zellen verbinden', split: 'Zelle teilen' }[op] || 'Zellrolle';
    const m = adopt(t);
    if (!t.manual) { setSel(m.id); commit(label, () => persist({ ...m, ...next, regionId: undefined }), () => unpersist(current(m.id))); }
    else change(label, { ...t, ...cur }, { ...t, ...next });
  }
  async function recognizeInRegion() {
    const t = selObj; if (!t || t.type !== 'table') return;
    if (!t.manual) { A.toast('Diese Tabelle stammt bereits aus der Erkennung.'); return; }
    try {
      const r = await api(`/documents/${doc.id}/table-corrections`, { method: 'POST', body: { id: crypto.randomUUID(), op: 'create', beforeRegionId: t.regionId ?? null, page: t.page, x0: t.x, y0: t.y, x1: t.x + t.w, y1: t.y + t.h } });
      if (r?.region) {
        const next = { ...regionToObject(r.region, labelOf), id: t.id };
        setManual((ms) => ms.map((m) => (m.id === t.id ? next : m)));
        // Undoable like any other change: undo restores the boundaries drawn before.
        setHist((h) => ({ past: [...h.past, { label: 'Im Bereich erkennen', apply: () => persist({ ...next, regionId: current(t.id)?.regionId }), revert: () => persist({ ...t, regionId: current(t.id)?.regionId }) }], future: [] }));
        A.toast('Zeilen und Spalten aus dem Text im Bereich vorgeschlagen. Sie bleiben bearbeitbar.');
      }
    } catch (e) { A.toast('Erkennung im Bereich fehlgeschlagen: ' + e.message); }
  }


  function exportJson() {
    const data = {
      document: { id: doc.id, title: doc.title, file: doc.file, date: doc.date, labels: doc.labels, schema: SCHEMAS.find((x) => x.id === doc.schema)?.name ?? null },
      fields: doc.fields.map((f) => ({ key: f.key, label: f.label, value: f.raw ?? f.value, confirmed: f.st === 'confirmed' || f.st === 'corrected', confidence: f.conf })),
      structure: objs.concat(manual.filter((o) => o.page !== pg)).map((o) => ({ type: o.type, page: o.page, box: [o.x, o.y, o.x + o.w, o.y + o.h], manual: !!o.manual, label: o.label, ...(o.type === 'table' ? { rows: o.grid ?? [o.head ?? [], ...(o.cells ?? [])] } : {}) })),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: (doc.title || 'dokument') + '.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  /* ---- ribbon content ---- */
  const RB = ({ ic, l, on, dis, why, run, k }) => html`<button class="rb" aria-pressed=${on} disabled=${dis} title=${dis ? why : k ? `${l} (${k})` : l} onClick=${run}><${Icon} n=${ic} s=${18} />${l}</button>`;
  const RS = ({ ic, l, dis, why, run, on }) => html`<button class="rb small" aria-pressed=${on} disabled=${dis} title=${dis ? why : l} onClick=${run}><${Icon} n=${ic} s=${14} />${l}</button>`;
  const docSchema = SCHEMAS.find((x) => x.id === doc.schema);
  const G = ({ cap, children }) => html`<div class="grp"><div class="items">${children}</div><div class="cap">${cap}</div></div>`;
  const tools = html`<${G} cap="Werkzeug"><${RB} ic="mouse-pointer-2" l="Auswahl" k="V" on=${tool === 'select'} run=${() => setTool('select')} /><${RB} ic="hand" l="Verschieben" k="H" on=${tool === 'pan'} run=${() => setTool('pan')} /><${RB} ic="square-dashed" l="Bereich" k="B" on=${tool === 'draw'} run=${() => setTool('draw')} /></${G}>`;
  const history = html`<${G} cap="Verlauf"><div class="rcol"><${RS} ic="undo-2" l="Rückgängig" dis=${!hist.past.length} why="Nichts rückgängig zu machen" run=${undo} /><${RS} ic="redo-2" l="Wiederholen" dis=${!hist.future.length} why="Nichts zu wiederholen" run=${redo} /></div></${G}>`;
  const drawAs = html`<${G} cap="Neuer Bereich als"><div class="seg">${['heading', 'text', 'field', 'table', 'image'].map((t) => html`<button key=${t} class=${drawType === t ? 'on' : ''} onClick=${() => { setDrawType(t); setTool('draw'); }}><span class="state-dot" style=${{ background: TYPE_COLOR[t] }}></span>${TYPE_NAME[t]}</button>`)}</div></${G}>`;
  const isTable = selObj?.type === 'table';
  const fieldOpen = field && !['confirmed', 'corrected'].includes(field.st);
  const bands = {
    home: html`${history}${tools}<${G} cap="Einordnen"><div class="rcol" style=${{ gap: 4 }}>
        <select class="input rsel" aria-label="Schema" value=${docSchema?.id ?? ''} onChange=${(e) => e.target.value && e.target.value !== docSchema?.id && A.setSchema(doc.id, e.target.value)}>${docSchema ? null : html`<option value="">Schema zuordnen …</option>`}${SCHEMAS.filter((x) => x.active || x.id === docSchema?.id).map((x) => html`<option key=${x.id} value=${x.id}>Schema: ${x.name}</option>`)}</select>
        <select class="input rsel" aria-label="Label hinzufügen" value="" onChange=${(e) => e.target.value && A.setLabels(doc.id, [...doc.labels, e.target.value])}><option value="">Label hinzufügen …</option>${LABELS.filter((l) => !doc.labels.includes(l)).map((l) => html`<option key=${l} value=${l}>${l}</option>`)}</select></div>
        <div class="rchips">${doc.labels.length ? doc.labels.map((l) => html`<span key=${l} class="chip">${l}<button aria-label=${'Label entfernen: ' + l} onClick=${() => A.setLabels(doc.id, doc.labels.filter((x) => x !== l))}>×</button></span>`) : html`<span class="muted" style=${{ fontSize: 12 }}>Keine Labels</span>`}</div></${G}>
      <${G} cap="Anzeigen"><${RB} ic=${showAnn ? 'eye' : 'eye-off'} l="Markierungen" on=${showAnn} run=${() => setShowAnn(!showAnn)} /></${G}>
      <${G} cap="Dokument"><${RB} ic="refresh-cw" l="Neu analysieren" dis=${busy} why="Eine Analyse läuft bereits. Sie wird nicht doppelt gestartet." run=${() => A.retry(doc.id)} /><${RB} ic="send" l="Veröffentlichen" dis=${doc.state !== 'ready' || !docSchema} why=${!docSchema ? 'Ordnen Sie zuerst ein Schema zu.' : doc.state === 'published' ? 'Bereits veröffentlicht; neue Korrekturen erzeugen eine neue Revision.' : 'Erst alle Pflichtfelder bestätigen.'} run=${() => A.publish(doc.id)} /><${RB} ic="download" l="Exportieren" run=${exportJson} /></${G}>`,
    page: html`${history}<${G} cap="Erkennung"><${RB} ic="scan-text" l="Neu lesen" dis=${busy} why="Analyse läuft bereits." run=${() => A.retry(doc.id)} /></${G}>`,
    text: html`${history}<${G} cap="Text"><${RB} ic="text-cursor" l="Textblock" on=${tool === 'draw' && drawType === 'text'} run=${() => { setDrawType('text'); setTool('draw'); }} /><${RB} ic="list-ordered" l="Lesereihenfolge" run=${() => { setLeftOpen(true); setLeftTab('outline'); }} /></${G}><${G} cap="Darstellung"><${RB} ic="file-type" l="Erkannter Text" on=${rep === 'text'} run=${() => setRep(rep === 'text' ? 'original' : 'text')} /></${G}>`,
    fields: html`${history}<${G} cap="Wert"><${RB} ic="check" l="Bestätigen" k="Enter" dis=${!fieldOpen} why=${field ? 'Wert ist bereits bestätigt.' : 'Wählen Sie ein Feld im Dokument oder links.'} run=${() => A.decide(doc.id, field.key, 'confirm')} /><${RB} ic="pencil" l="Korrigieren" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => { setRightOpen(true); document.getElementById('insp-value')?.focus(); }} /><${RB} ic="circle-slash" l="Verwerfen" dis=${!fieldOpen || field?.value == null} why="Kein offener Vorschlag ausgewählt." run=${() => A.decide(doc.id, field.key, 'reject')} /><${RB} ic="circle-off" l="Nicht vorhanden" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => A.decide(doc.id, field.key, 'absent')} /></${G}>
      <${G} cap="Position"><${RB} ic="crosshair" l="Neu markieren" dis=${!field} why="Wählen Sie zuerst ein Feld." run=${() => { setDrawType('field'); setTool('draw'); }} /></${G}>
      <${G} cap="Dokument"><${RB} ic="list-checks" l="Nächster offener" run=${() => { const nx = doc.fields.find((x) => ['extracted', 'missing'].includes(x.st) && (x.conf < 0.85 || x.st === 'missing') && x.key !== field?.key); if (nx) setSel('f-' + nx.key); else A.toast('Keine offenen Werte mehr in diesem Dokument.'); }} /></${G}>`,
    tables: html`${history}<${G} cap="Anlegen"><${RB} ic="table-2" l="Tabelle zeichnen" on=${tool === 'draw' && drawType === 'table'} run=${() => { setDrawType('table'); setTool('draw'); }} /><${RB} ic="wand-sparkles" l="Im Bereich erkennen" dis=${!isTable} why="Zeichnen oder wählen Sie zuerst eine Tabelle." run=${recognizeInRegion} /></${G}>
      <${G} cap="Grenzen"><div class="rcol"><${RS} ic="between-vertical-start" l="Spalte teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addcol')} /><${RS} ic="between-horizontal-start" l="Zeile teilen" dis=${!isTable} why="Wählen Sie eine Tabelle." run=${() => tableOp('addrow')} /></div><div class="rcol"><${RS} ic="eraser" l="Spaltengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delcol')} /><${RS} ic="eraser" l="Zeilengrenze weg" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('delrow')} /></div></${G}>
      <${G} cap="Zellen"><div class="rcol"><${RS} ic="merge" l="Verbinden" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('merge')} /><${RS} ic="split" l="Teilen" dis=${!cell} why="Wählen Sie eine verbundene Zelle." run=${() => tableOp('split')} /></div><div class="rcol"><${RS} ic="heading" l="Kopfzeile" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:header')} /><${RS} ic="sigma" l="Summenzeile" dis=${!cell} why="Wählen Sie eine Zelle." run=${() => tableOp('role:total')} /></div></${G}>`,
    images: html`${history}<${G} cap="Bild"><${RB} ic="image-plus" l="Bild markieren" on=${tool === 'draw' && drawType === 'image'} run=${() => { setDrawType('image'); setTool('draw'); }} /></${G}>`,
    structure: html`${history}${tools}${drawAs}<${G} cap="Gliederung"><${RB} ic="list-tree" l="Gliederung" on=${leftOpen && leftTab === 'outline'} run=${() => { setLeftOpen(true); setLeftTab('outline'); }} /></${G}>`,
  };
  const openFields = doc.fields.filter((x) => (x.st === 'missing' && !x.notPresent) || (x.st === 'extracted' && x.conf < 0.85));
  const openN = openFields.length;
  const firstOpen = doc.dupOf ? null : openFields[0];
  const TABS = [['home', 'Start'], ['page', 'Seite'], ['text', 'Text'], ['fields', 'Felder', openN], ['tables', 'Tabellen'], ['images', 'Bilder'], ['structure', 'Struktur']];

  function dragPane(side, e) {
    const sx = e.clientX, w0 = side === 'l' ? lw : rw; const el = e.currentTarget; el.classList.add('drag');
    const mv = (ev) => { const d = ev.clientX - sx; const w = Math.max(180, Math.min(460, side === 'l' ? w0 + d : w0 - d)); side === 'l' ? setLw(w) : setRw(w); };
    const up = () => { el.classList.remove('drag'); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  }
  function fit(kind) { const v = viewerRef.current; if (!v) return; const zw = ((v.clientWidth - 48) / PW) * 100, zh = ((v.clientHeight - 48) / PH) * 100; setZoom(Math.round(kind === 'width' ? zw : Math.min(zw, zh))); }
  const procIdx = doc.state === 'queued' || doc.state === 'uploaded' ? -1 : doc.state === 'processing' ? doc.stage ?? 2 : doc.state === 'failed' ? 1 : doc.state === 'partial' ? 3 : 6;

  return html`<${Fragment}>
  <div class="ed">
    <div class="edhead">
      <a class="icon-btn" href=${BASE + 'documents'} aria-label="Zurück zu den Dokumenten"><${Icon} n="arrow-left" /></a>
      <h2>${doc.title}</h2><${Badge} state=${doc.state} />
      ${doc.state === 'published' && hist.past.length ? html`<span class="badge b-warn" title="Neuere Korrekturen sind noch nicht veröffentlicht">Unveröffentlichte Änderungen</span>` : null}
      <span class="muted" style=${{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${doc.from} · <button class="linkish" title="Schema und Labels rechts unter „Dokument“" onClick=${() => { setSel(null); setRightOpen(true); }}>${docSchema ? docSchema.name + ' v' + docSchema.version : 'kein Schema'}</button></span>
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
        ${firstOpen ? html`<a class="btn sm" href=${BASE + 'review/' + doc.id + '~' + firstOpen.key}><${Icon} n="list-checks" s=${14} />Werte prüfen</a>` : null}
        ${doc.state === 'ready' && docSchema ? html`<button class="btn sm primary" onClick=${() => A.publish(doc.id)}><${Icon} n="send" s=${14} />Veröffentlichen</button>` : null}
        <button class="btn sm" aria-pressed=${expert} title="Werkzeuge für Felder, Tabellen und Struktur" onClick=${() => { setExpert(!expert); setTool('select'); if (expert && selObj && selObj.type !== 'field') setSel(null); }}><${Icon} n=${expert ? 'check' : 'pencil-ruler'} s=${14} />${expert ? 'Fertig' : 'Bearbeiten'}</button>
        ${expert ? null : html`<button class="icon-btn" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} aria-label="Werte ein/aus" title="Werte ( ] )"><${Icon} n="panel-right" /></button>`}
        <button class="icon-btn" title="Dokument löschen" aria-label="Dokument löschen" onClick=${() => { A.deleteDocs([doc.id]); nav('documents'); }}><${Icon} n="trash-2" /></button>
      </span>
    </div>
    ${expert ? html`<div class=${'ribbon' + (ribbonOpen ? '' : ' collapsed')}>
      <div class="rtabs" role="tablist" aria-label="Werkzeugleiste">
        ${TABS.map(([id, l, n]) => html`<button key=${id} role="tab" aria-selected=${tab === id} class=${'rtab' + (tab === id ? ' on' : '')} onClick=${() => { setTab(id); if (!ribbonOpen) setRibbonOpen(true); }}>${l}${n ? html`<span class="n num">${n}</span>` : null}</button>`)}
        <span class="r">
          <button class="icon-btn" aria-pressed=${leftOpen} onClick=${() => setLeftOpen(!leftOpen)} aria-label="Strukturbereich ein/aus" title="Struktur ( [ )"><${Icon} n="panel-left" /></button>
          <button class="icon-btn" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} aria-label="Inspektor ein/aus" title="Inspektor ( ] )"><${Icon} n="panel-right" /></button>
          <button class="icon-btn" onClick=${() => setRibbonOpen(!ribbonOpen)} aria-label=${ribbonOpen ? 'Ribbon einklappen' : 'Ribbon ausklappen'} title="Ribbon ein/aus"><${Icon} n=${ribbonOpen ? 'chevron-up' : 'chevron-down'} /></button>
        </span>
      </div>
      <div class="band" role="tabpanel">${bands[tab]}</div>
    </div>` : null}
    ${doc.state !== 'ready' && doc.state !== 'published' && doc.state !== 'review' ? html`<div class="proc" role="status">
      <span class="stages" style=${{ width: 220, flex: 'none' }}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${doc.state === 'failed' && i === procIdx ? 'fail' : i < procIdx ? 'done' : i === procIdx && doc.state === 'processing' ? 'run' : ''}></span>`)}</span>
      <span>${doc.state === 'failed' ? doc.note : doc.state === 'partial' ? doc.note || 'Text und Layout fertig; Felder nur teilweise.' : doc.state === 'processing' ? `Analyse läuft: ${STAGES[procIdx]}. Sie können weiterarbeiten; manuelle Bereiche bleiben erhalten.` : 'Wartet auf einen freien Analyse-Platz.'}</span>
      ${doc.state === 'failed' ? html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => A.retry(doc.id)}>Erneut versuchen</button>` : null}
      ${doc.state === 'partial' ? html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => { setExpert(true); setTab('structure'); setTool('draw'); }}>Manuell strukturieren</button>` : null}</div>` : null}
    <div class="edbody">
      ${expert && leftOpen ? html`<aside class="pane l" style=${{ width: lw }} aria-label="Struktur">
        <div class="ptabs">${[['pages', 'Seiten'], ['outline', 'Gliederung'], ['fields', 'Felder']].map(([id, l]) => html`<button key=${id} class=${'chip' + (leftTab === id ? ' on' : '')} onClick=${() => setLeftTab(id)}>${l}</button>`)}</div>
        ${leftTab === 'pages' ? html`<div style=${{ padding: 10, display: 'grid', gap: 10 }}>${Array.from({ length: source.count }, (_, i) => html`<button key=${i} class=${'card' + (pg === i + 1 ? ' on' : '')} aria-current=${pg === i + 1 ? 'page' : undefined} style=${{ padding: 6, outline: pg === i + 1 ? '2px solid var(--accent)' : undefined }} onClick=${() => { setPg(i + 1); setSel(null); }}><div class="thumb" style=${{ aspectRatio: '1/1.41' }}><i class="h"></i><i></i><i></i><i style=${{ width: '60%' }}></i></div><span class="muted num" style=${{ textAlign: 'center' }}>Seite ${i + 1}</span></button>`)}</div>`
        : leftTab === 'fields' ? html`<div class="outline" style=${{ padding: 6 }}>${doc.fields.length ? doc.fields.map((fl) => html`<button key=${fl.key} class=${sel === 'f-' + fl.key ? 'on' : ''} onClick=${() => { selectField(fl.key); setTab('fields'); }}><${ValState} st=${fl.st} conf=${fl.conf} /><span style=${{ flex: 1 }}>${fl.label}</span><span class="muted num" style=${{ fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 }}>${fmtVal(fl)}</span></button>`) : html`<div class="empty" style=${{ padding: 20 }}><p>Keine Felder. Ordnen Sie ein Schema zu oder markieren Sie ein Feld.</p><button class="btn sm" onClick=${() => { setDrawType('field'); setTool('draw'); }}>Feld markieren</button></div>`}</div>`
        : html`<div class="outline" style=${{ padding: 6 }}>
            ${['heading', 'text', 'table', 'image', 'field'].map((t) => { const list = objs.filter((o) => o.type === t); return html`<${Fragment} key=${t}><div class="section-t" style=${{ padding: '0 10px', display: 'flex', alignItems: 'center' }}>${TYPE_NAME[t]}${t === 'table' ? 'n' : t === 'heading' ? 'en' : t === 'image' ? 'er' : t === 'text' ? 'e' : 'er'}<button class="icon-btn" style=${{ marginLeft: 'auto', width: 22, height: 22 }} aria-label=${TYPE_NAME[t] + ' anlegen'} title=${TYPE_NAME[t] + ' zeichnen'} onClick=${() => { setDrawType(t); setTool('draw'); }}><${Icon} n="plus" s=${13} /></button></div>
              ${list.length ? list.map((o) => html`<button key=${o.id} class=${sel === o.id ? 'on' : ''} onClick=${() => { setSel(o.id); setCell(null); }} style=${{ paddingLeft: o.level === 2 ? 22 : 10 }}><span class="sw" style=${{ background: TYPE_COLOR[o.type] }}></span><span style=${{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${o.label}</span>${o.manual ? html`<span class="muted" style=${{ marginLeft: 'auto', fontSize: 11 }}>manuell</span>` : null}</button>`) : html`<div class="muted" style=${{ padding: '2px 10px', fontSize: 12 }}>Keine</div>`}</${Fragment}>`; })}</div>`}
      </aside><div class="resizer" role="separator" aria-orientation="vertical" aria-label="Struktur-Breite" onMouseDown=${(e) => dragPane('l', e)}></div>` : null}
      <div class="viewer" ref=${viewerRef} style=${{ cursor: tool === 'draw' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default' }}>
        ${rep === 'text' ? html`<div class="sheet" style=${{ width: PW * scale, padding: 40 * scale, fontSize: 13 * scale, fontFamily: 'Inter, sans-serif', minHeight: PH * scale }}>${base.items.map((it, i) => html`<p key=${i} style=${{ margin: '0 0 6px', fontWeight: it.bold ? 700 : 400 }}>${it.txt}</p>`)}</div>`
        : html`<div class="sheet" ref=${sheetRef} style=${{ width: PW * scale, height: PH * scale }} onMouseDown=${onDown}>
          ${source.img ? html`<img class="pg-img" src=${source.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<${PageWait} doc=${doc} status=${source.status} />`}
          ${(showAnn || !expert) && (expert ? objs : objs.filter((x) => x.type === 'field')).map((o) => { const fl = o.type === 'field' ? doc.fields.find((x) => x.key === o.key) : null; const st = fl ? fl.st : o.proposal ? 'suggested' : 'ok'; const color = TYPE_COLOR[o.type];
            return html`<div key=${o.id} class=${'ann' + (sel === o.id ? ' sel' : '') + (st === 'suggested' || (fl && fl.st === 'extracted' && fl.conf < 0.85) ? ' st-suggested' : '')} style=${{ left: o.x * 100 + '%', top: o.y * 100 + '%', width: o.w * 100 + '%', height: o.h * 100 + '%', borderColor: color, color, pointerEvents: tool === 'draw' ? 'none' : 'auto', background: fl && fl.st === 'missing' ? 'repeating-linear-gradient(45deg,transparent 0 4px,rgba(225,140,137,.12) 4px 8px)' : undefined }}
              onMouseDown=${(e) => { if (tool === 'select') { e.stopPropagation(); setSel(o.id); if (o.type !== 'table') setCell(null); if (o.type === 'field') setTab((t) => (t === 'home' || t === 'structure' ? 'fields' : t)); } }} title=${TYPE_NAME[o.type] + ': ' + o.label}>
              ${sel === o.id ? html`<span class="tag" style=${{ background: color }}>${TYPE_NAME[o.type]} · ${o.label}${fl ? ' · ' + ({ confirmed: 'bestätigt', corrected: 'korrigiert', missing: 'fehlt', rejected: 'verworfen' }[fl.st] || pct(fl.conf)) : ''}</span>` : null}
              ${o.type === 'table' && html`${o.cols.map((c, i) => html`<div key=${'c' + i} class="vline" style=${{ left: c * 100 + '%' }}></div>`)}${o.rows.map((r, i) => html`<div key=${'r' + i} class="hline" style=${{ top: r * 100 + '%', borderTopStyle: (o.roles || {})[i] === 'header' ? 'solid' : 'dashed' }}></div>`)}
                ${sel === o.id ? (() => { const cs = [0, ...o.cols, 1], rs = [0, ...o.rows, 1]; return rs.slice(0, -1).flatMap((r0, ri) => cs.slice(0, -1).map((c0, ci) => { const m = (o.merges || []).find((x) => x.r === ri && x.c === ci); const c1 = m ? cs[Math.min(ci + m.cs, cs.length - 1)] : cs[ci + 1]; const on = cell && cell.r === ri && cell.c === ci; return html`<div key=${ri + '-' + ci} onMouseDown=${(e) => { e.stopPropagation(); setSel(o.id); setCell({ r: ri, c: ci }); setTab('tables'); }} class=${on ? 'cellsel' : ''} style=${{ position: 'absolute', left: c0 * 100 + '%', top: r0 * 100 + '%', width: (c1 - c0) * 100 + '%', height: (rs[ri + 1] - r0) * 100 + '%', cursor: 'cell' }}></div>`; })); })() : null}`}
              ${o.manual && sel === o.id ? html`<span class="h" style=${{ right: -5, bottom: -5, cursor: 'nwse-resize' }} onMouseDown=${(e) => startResize(e, o)}></span>` : null}
            </div>`; })}
          ${draft ? html`<div class="draw" style=${{ left: draft.x * 100 + '%', top: draft.y * 100 + '%', width: draft.w * 100 + '%', height: draft.h * 100 + '%' }}></div>` : null}
        </div>`}
      </div>
      ${rightOpen ? html`<div class="resizer" role="separator" aria-orientation="vertical" aria-label="Inspektor-Breite" onMouseDown=${(e) => dragPane('r', e)}></div><aside class="pane r" style=${{ width: rw }} aria-label="Inspektor">${!selObj && doc.fields.length ? html`<div class="pane-h">Werte</div><div class="outline" style=${{ padding: 6 }}>${doc.fields.map((fl) => html`<button key=${fl.key} onClick=${() => selectField(fl.key)}><${ValState} st=${fl.st} conf=${fl.conf} /><span class="muted">${fl.label}</span><span class="num" style=${{ marginLeft: 'auto', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis' }}>${fl.st === 'missing' ? html`<span class="muted">${fl.notPresent ? 'nicht vorhanden' : 'fehlt'}</span>` : fmtVal(fl)}</span></button>`)}</div>` : null}<${Inspector} doc=${doc} o=${selObj} field=${field} cell=${cell} expert=${expert} onBack=${() => { setSel(null); setCell(null); }} onChange=${(patch) => { const o = selObj; if (o.pending) { const next = { ...o, ...patch, pending: false }; setManual((ms) => ms.filter((m) => m.id !== o.id)); commit('Feld markieren', () => persist({ ...next, regionId: undefined }), () => unpersist(current(next.id))); } else { const m = adopt(o); if (!o.manual) { setSel(m.id); commit('Ändern', () => persist({ ...m, ...patch, regionId: undefined }), () => unpersist(current(m.id))); } else change('Ändern', o, { ...o, ...patch }); } }}
              onCell=${async (r, c, text) => { const o = selObj; if (!o.manual || !o.regionId) { A.toast('Erst die Tabelle übernehmen: eine Grenze verschieben oder „Im Bereich erkennen“.'); return; } try { const reg = await editCell(doc.id, o, r, c, text); if (reg) setManual((ms) => ms.map((m) => (m.id === o.id ? { ...regionToObject(reg, labelOf), id: o.id } : m))); } catch (e) { A.toast('Nicht gespeichert: ' + e.message); } }}
              onDelete=${() => removeObj(selObj)} /></aside>` : null}
    </div>
    <footer class="status" aria-label="Ansicht">
      <select aria-label="Darstellung" value=${rep} onChange=${(e) => setRep(e.target.value)}><option value="original">Original</option><option value="text">Erkannter Text</option></select>
      <span class="sep"></span>
      <button class="icon-btn" aria-label="Vorherige Seite" disabled=${pg <= 1} onClick=${() => { setPg(pg - 1); setSel(null); }}><${Icon} n="chevron-left" s=${14} /></button><span class="num">Seite ${pg} von ${source.count}</span><button class="icon-btn" aria-label="Nächste Seite" disabled=${pg >= source.count} onClick=${() => { setPg(pg + 1); setSel(null); }}><${Icon} n="chevron-right" s=${14} /></button>
      <span class="sep"></span>
      <button class="icon-btn" aria-label="Verkleinern" onClick=${() => setZoom(Math.max(40, zoom - 10))}><${Icon} n="minus" s=${14} /></button><span class="num" style=${{ width: 40, textAlign: 'center' }}>${zoom} %</span><button class="icon-btn" aria-label="Vergrößern" onClick=${() => setZoom(Math.min(300, zoom + 10))}><${Icon} n="plus" s=${14} /></button>
      <button class="btn sm ghost" onClick=${() => fit('page')}>Ganze Seite</button><button class="btn sm ghost" onClick=${() => fit('width')}>Seitenbreite</button>
      <span class="r muted">${saving ? "Speichert … · " : ""}${tool === 'draw' ? `Ziehen Sie einen Bereich: ${TYPE_NAME[drawType]} · Esc beendet` : tool === 'pan' ? 'Verschieben · V für Auswahl' : selObj ? TYPE_NAME[selObj.type] + ' ausgewählt' : expert ? 'V Auswahl · B Bereich · [ ] Bereiche' : ''}</span>
    </footer>
  </div></${Fragment}>`;
}

function Inspector({ doc, o, field, cell, expert, onBack, onChange, onCell, onDelete }) {
  const { A } = useApp();
  const [val, setVal] = useState(field?.value ?? '');
  useEffect(() => setVal(field?.value ?? ''), [field?.key, field?.value]);
  const schema = SCHEMAS.find((x) => x.id === doc.schema);
  const flatFolders = [...FOLDERS, ...FOLDERS.flatMap((x) => x.children || [])];
  if (!o) return html`<div class="pane-h">Dokument</div><div style=${{ padding: 12 }}>
    <dl class="kv"><dt>Titel</dt><dd><input key=${'t' + doc.title} class="input" aria-label="Titel" defaultValue=${doc.title} onBlur=${(e) => e.target.value.trim() && e.target.value !== doc.title && A.updateDoc(doc.id, { title: e.target.value.trim() })} /></dd>
      <dt>Datum</dt><dd><input key=${'d' + doc.date} class="input" type="date" aria-label="Datum" defaultValue=${doc.date} onChange=${(e) => A.updateDoc(doc.id, { documentDate: e.target.value || null })} /></dd>
      <dt>Ordner</dt><dd><select class="input" aria-label="Ordner" value=${doc.folder} onChange=${(e) => A.moveDocs([doc.id], e.target.value)}>${flatFolders.map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select></dd>
      <dt>Labels</dt><dd>${doc.labels.map((l) => html`<span key=${l} class="chip" style=${{ marginRight: 4 }}>${l}<button aria-label=${'Label entfernen: ' + l} style=${{ border: 0, background: 'none', color: 'inherit', padding: 0, marginLeft: 2 }} onClick=${() => A.setLabels(doc.id, doc.labels.filter((x) => x !== l))}>×</button></span>`)}
        <select class="input" style=${{ width: 'auto', height: 24 }} aria-label="Label hinzufügen" value="" onChange=${(e) => e.target.value && A.setLabels(doc.id, [...doc.labels, e.target.value])}><option value="">+</option>${LABELS.filter((l) => !doc.labels.includes(l)).map((l) => html`<option key=${l} value=${l}>${l}</option>`)}</select></dd>
      <dt>Schema</dt><dd>${schema ? html`<a href=${BASE + 'schema/' + schema.id}>${schema.name}</a>${schema.assign.labels.length ? html` <span class="muted" style=${{ fontSize: 12 }}>über Label „${schema.assign.labels[0]}“</span>` : null}` : html`<select class="input" onChange=${(e) => e.target.value && A.setSchema(doc.id, e.target.value)}><option value="">Schema zuordnen …</option>${SCHEMAS.filter((x) => x.active).map((x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select>`}</dd></dl>
    <div class="section-t">Revisionen</div>
    ${schema ? html`<a class="btn sm" href=${BASE + 'data/' + schema.id}>Daten und Revisionen ansehen</a>` : html`<p class="muted" style=${{ fontSize: 12 }}>Revisionen gibt es für Dokumente mit Schema.</p>`}
    ${expert ? html`<p class="muted" style=${{ fontSize: 12, marginTop: 14 }}>Wählen Sie ein Objekt im Dokument, um seine Eigenschaften zu sehen.</p>` : null}</div>`;
  const head = html`<div class="pane-h"><button class="icon-btn" style=${{ marginLeft: -6 }} aria-label="Zurück zu allen Werten" title="Alle Werte" onClick=${onBack}><${Icon} n="arrow-left" s=${14} /></button><span class="state-dot" style=${{ background: TYPE_COLOR[o.type], borderRadius: 2 }}></span>${TYPE_NAME[o.type]}<span class="r muted" style=${{ fontWeight: 400, fontSize: 12 }}>${o.pending ? 'noch nicht gespeichert' : o.virtual ? '' : o.manual ? 'manuell' : 'erkannt'}</span></div>`;
  const geom = !expert || o.virtual ? null : html`<div class="section-t">Geometrie</div><dl class="kv num"><dt>Seite</dt><dd>${o.page}</dd><dt>Position</dt><dd>x ${pct(o.x)} · y ${pct(o.y)}</dd><dt>Größe</dt><dd>${pct(o.w)} × ${pct(o.h)}</dd></dl>${o.manual ? html`<div style=${{ display: 'flex', gap: 6, marginTop: 8 }}><button class="btn sm danger" onClick=${onDelete}><${Icon} n="trash-2" s=${14} />Löschen</button></div>` : null}`;
  if (o.type === 'field') {
    if (!field) return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label for="insp-fieldkey">Feld</label><select id="insp-fieldkey" class="input" value="" onChange=${(e) => e.target.value && onChange({ key: e.target.value, apiKey: undefined, label: schema?.fields.find((x) => x.key === e.target.value)?.name })}><option value="">Feld wählen …</option>${(schema?.fields || []).map((x) => html`<option key=${x.key} value=${x.key}>${x.name}</option>`)}</select></div>
      ${schema ? html`<p class="muted" style=${{ fontSize: 12 }}>Der Text im Bereich wird zum Wert des Feldes; die Markierung lernt Docuvate als Beispiel.</p>` : html`<p class="muted" style=${{ fontSize: 12 }}>Ordnen Sie zuerst ein Schema zu.</p>`}${geom}</div>`;
    const done = ['confirmed', 'corrected'].includes(field.st);
    return html`${head}<div style=${{ padding: 12, display: 'grid', gap: 10 }}>
      <div><div class="muted" style=${{ fontSize: 12 }}>${field.label}</div><div style=${{ display: 'flex', alignItems: 'center', gap: 6 }}><${ValState} st=${field.st} conf=${field.conf} /><b>${{ confirmed: 'Bestätigt', corrected: 'Manuell korrigiert', missing: field.notPresent ? 'Nicht vorhanden (bestätigt)' : 'Nicht gefunden', rejected: 'Verworfen', extracted: field.conf >= 0.85 ? 'Erkannt' : 'Unsicher' }[field.st]}</b>${field.st === 'extracted' ? html`<span class=${'badge ' + confTone(field.conf)}>${pct(field.conf)}</span>` : null}</div></div>
      <form onSubmit=${(e) => { e.preventDefault(); A.decide(doc.id, field.key, 'correct', field.cur || field.unit ? Number(String(val).replace(/\./g, '').replace(',', '.')) || val : val); }}><label class="muted" style=${{ fontSize: 12 }} for="insp-value">Wert</label><div style=${{ display: 'flex', gap: 6, marginTop: 3 }}><input id="insp-value" class="input" value=${val ?? ''} onInput=${(e) => setVal(e.target.value)} /><button class="btn" type="submit">Speichern</button></div>
        ${field.st === 'corrected' ? html`<div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>Erkannt war: ${fmtVal({ ...field, value: field.orig ?? field.value })} · Ihre Korrektur gilt.</div>` : null}</form>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button class="btn primary sm" disabled=${done || field.value == null} onClick=${() => A.decide(doc.id, field.key, 'confirm')}><${Icon} n="check" s=${14} />Bestätigen</button><button class="btn sm" disabled=${done} onClick=${() => A.decide(doc.id, field.key, 'reject')}>Verwerfen</button><button class="btn sm" onClick=${() => A.decide(doc.id, field.key, 'absent')}>Nicht vorhanden</button>${done ? html`<button class="btn sm ghost" onClick=${() => A.decide(doc.id, field.key, 'reopen')}>Wieder öffnen</button>` : null}</div>
      ${field.alt ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Kandidaten</div>${[{ v: field.value, why: 'aktueller Vorschlag', c: field.conf }, ...field.alt].map((a) => html`<button key=${a.v} class="cand" style=${{ marginBottom: 4 }} onClick=${() => A.decide(doc.id, field.key, 'correct', a.v)}><b class="num">${fmtVal({ ...field, value: a.v })}</b><span class="muted" style=${{ fontSize: 12 }}>${a.why}</span><span class="c num">${pct(a.c)}</span></button>`)}</div>` : null}
      <div><div class="section-t" style=${{ marginTop: 0 }}>Beleg</div><div class="crop">${field.value == null ? html`<span style=${{ color: 'var(--page-muted)' }}>Keine Fundstelle. Sie können den Wert oben eintragen${expert ? ' oder die Stelle mit „Neu markieren“ zeigen' : ''}.</span>` : html`<mark>${field.raw ?? fmtVal(field)}</mark>`}</div>${o.virtual || field.st === 'missing' ? null : html`<div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>Seite ${o.page} · Konfidenz ${pct(field.conf)}</div>`}</div>
      ${geom}</div>`;
  }
  if (o.type === 'table') {
    const ncols = o.cols.length + 1, nrows = o.rows.length + 1;
    const grid = o.grid ?? [o.head ?? [], ...(o.cells ?? [])];
    if (cell) { const txt = grid[cell.r]?.[cell.c] ?? ''; const role = (o.roles || {})[cell.r] || 'data';
      return html`${head}<div style=${{ padding: 12, display: 'grid', gap: 8 }}><b>Zelle Zeile ${cell.r + 1}, Spalte ${cell.c + 1}</b>
        <div class="form-row"><label for="insp-cell">Inhalt</label><input id="insp-cell" key=${o.id + cell.r + ':' + cell.c + txt} class="input" defaultValue=${txt} onBlur=${(e) => e.target.value !== txt && onCell(cell.r, cell.c, e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} /></div>
        <div class="form-row"><label for="insp-role">Zeilenrolle</label><select id="insp-role" class="input" value=${role} onChange=${(e) => onChange({ roles: { ...(o.roles || {}), [cell.r]: e.target.value } })}><option value="header">Kopf</option><option value="data">Daten</option><option value="section">Abschnitt</option><option value="total">Summe</option></select></div></div>`; }
    return html`${head}<div style=${{ padding: 12 }}>
      <div class="form-row"><label>Art</label><span>${o.semantic ?? 'Tabelle'}</span></div>
      <div class="form-row"><label>Struktur</label><span class="num">${nrows} Zeilen × ${ncols} Spalten${(o.merges || []).length ? ` · ${o.merges.length} verbunden` : ''}</span></div>
      ${grid.some((r) => r.some((c) => c)) ? null : html`<p class="muted" style=${{ fontSize: 12 }}>Noch keine Zellinhalte. „Im Bereich erkennen“ schlägt Grenzen aus dem Text vor; Sie können sie auch selbst setzen.</p>`}
      <p class="muted" style=${{ fontSize: 12 }}>Klicken Sie in eine Zelle, um sie zu bearbeiten. Grenzen gehören nur zu dieser Tabelle.</p>
      ${geom}</div>`;
  }
  if (o.type === 'image') return html`${head}<div style=${{ padding: 12 }}><dl class="kv"><dt>Art</dt><dd>${o.meta?.kind ?? 'Bild'}</dd></dl>${geom}</div>`;
  if (o.type === 'heading') return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label>Text</label><span>${o.label}</span></div><div class="form-row"><label>Ebene</label><div class="seg">${[1, 2, 3].map((l) => html`<button key=${l} class=${(o.level ?? 2) === l ? 'on' : ''} onClick=${() => onChange({ level: l })}>H${l}</button>`)}</div></div>${geom}</div>`;
  return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label>Text</label><div class="crop" style=${{ whiteSpace: 'pre-wrap' }}>${o.text || '—'}</div></div>${geom}</div>`;
}

/* ---------- schema studio ---------- */
function SchemaLibrary({ sub }) {
  const { S, A } = useApp();
  const [newOpen, setNewOpen] = useState(sub === 'new');
  const [catalog, setCatalog] = useState(null);
  useEffect(() => { if (newOpen && !catalog) loadMarketplace().then(setCatalog).catch(() => setCatalog({ schemas: [] })); }, [newOpen]);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Schemas</h1><p>Ein Schema beschreibt, welche Werte Docuvate aus einer Dokumentart lesen soll. Jeder Wert bleibt mit seinem Beleg verknüpft.</p></div>
      <div class="act"><label class="btn"><${Icon} n="file-input" />Importieren<input type="file" accept=".json,application/json" hidden onChange=${async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.format !== 'docuvate-schema' || !Array.isArray(j.draft?.fields)) throw new Error('Keine Docuvate-Schemadatei'); const labelIds = (j.labels || []).map((n) => S.tags.find((t) => t.name === n)?.id).filter(Boolean); const id = await A.newSchema(j.name || f.name.replace(/\.dvschema\.json$|\.json$/, ''), j.icon, { desc: j.description || '', fields: j.draft.fields.map((x) => ({ key: x.key, name: x.label, type: { number: 'decimal' }[x.fieldType] || x.fieldType, required: x.required, desc: x.description, pos: x.positiveExamples || [], neg: x.negativeExamples || [], showInFilter: x.showInFilter, role: x.role || null })), assign: { labelIds } }); if (id) nav('schema/' + id); } catch (err) { A.toast('Import fehlgeschlagen: ' + err.message); } }} /></label><a class="btn" href=${BASE + 'marketplace'}><${Icon} n="store" />Marktplatz</a><button class="btn primary" onClick=${() => setNewOpen(true)}><${Icon} n="plus" />Neues Schema</button></div></div>
    ${S.schemas.length ? null : html`<div class="empty"><h3>Noch kein Schema</h3><p>Beginnen Sie mit einem fertigen Schema aus dem Marktplatz, etwa für Rechnungen oder Verträge.</p><a class="btn primary" href=${BASE + 'marketplace'}><${Icon} n="store" />Zum Marktplatz</a></div>`}
    <div class="sch-list">${S.schemas.map((s) => html`<a key=${s.id} class="sch" href=${BASE + 'schema/' + s.id} style=${{ textDecoration: 'none' }}>
      <div class="top-row"><span class="ic"><${Icon} n=${s.icon} /></span><div style=${{ flex: 1 }}><div style=${{ fontWeight: 650 }}>${s.name}</div><div class="muted" style=${{ fontSize: 12 }}>Version ${s.version}</div></div><span class=${'badge ' + (s.active ? 'b-ok' : 'b-neutral')}>${s.active ? 'Aktiv' : 'Entwurf'}</span></div>
      <div class="t2" style=${{ fontSize: 12.5 }}>${s.desc}</div>
      <div class="meta"><span><b class="num">${s.fields.length}</b> Felder</span><span><b class="num">${fmtNum(s.docs)}</b> Dokumente</span></div>
      ${s.quality != null ? html`<div><div style=${{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span class="muted">Feldgenauigkeit (bestätigte Werte)</span><b class="num">${pct(s.quality)}</b></div><div class="qbar"><span style=${{ width: pct(s.quality).replace(' ', '') }}></span></div></div>` : html`<div class="muted" style=${{ fontSize: 12 }}>Noch keine Qualitätsdaten: zu wenige bestätigte Dokumente.</div>`}
    </a>`)}</div>
  </div></div>
  ${newOpen && html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && setNewOpen(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Neues Schema" style=${{ padding: 16 }}>
    <div style=${{ display: 'flex', alignItems: 'center', marginBottom: 12 }}><b style=${{ fontSize: 15 }}>Neues Schema</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} onClick=${() => setNewOpen(false)} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div style=${{ display: 'grid', gap: 8 }}>
      <button class="cand" onClick=${() => { setNewOpen(false); nav('schemas/wizard'); }}><${Icon} n="wand-sparkles" c="var(--accent-h)" /><div><b>Aus Beispieldokumenten</b><div class="muted" style=${{ fontSize: 12 }}>Docuvate schlägt die Felder vor, die es darin findet. Sie entscheiden.</div></div></button>
      <button class="cand" onClick=${async () => { const id = await A.newSchema('Neues Schema'); setNewOpen(false); if (id) nav('schema/' + id); }}><${Icon} n="square-plus" /><div><b>Leer beginnen</b><div class="muted" style=${{ fontSize: 12 }}>Felder selbst anlegen.</div></div></button>
      <div class="section-t" style=${{ display: 'flex', alignItems: 'center' }}>Aus dem Marktplatz<a href=${BASE + 'marketplace'} style=${{ marginLeft: 'auto', fontWeight: 500 }} onClick=${() => setNewOpen(false)}>Alle ansehen</a></div>
      <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6 }}>${(catalog?.schemas ?? []).slice(0, 6).map((t) => html`<button key=${t.id} class="cand" onClick=${async () => { const id = await A.newSchema(t.name, t.icon, catalogFrom(t), catalogRef(t)); setNewOpen(false); if (id) { loadMarketplace(true); nav('schema/' + id + '/assign'); } }}><${Icon} n=${t.icon} />${t.name}</button>`)}</div>
      <div class="section-t">Vorhandenes kopieren</div>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>${S.schemas.map((s) => html`<button key=${s.id} class="chip" onClick=${async () => { const id = await A.newSchema(s.name + ' (Kopie)', s.icon, s); setNewOpen(false); if (id) nav('schema/' + id); }}>${s.name}</button>`)}</div>
    </div></div></div>`}
  </${Fragment}>`;
}

function SchemaEditor({ id, sub }) {
  const { S, A } = useApp();
  const s = S.schemas.find((x) => x.id === id);
  const [tab, setTab] = useState(['assign', 'versions', 'quality'].includes(sub) ? sub : 'fields');
  const [selId, setSelId] = useState(s?.fields[0]?.id);
  const [sample, setSample] = useState(null);
  const [market, setMarket] = useState(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [diffOpen, setDiffOpen] = useState(false);
  useEffect(() => { loadMarketplace().then(setMarket).catch(() => {}); }, []);
  if (!s) return html`<div class="empty"><h3>Schema nicht gefunden</h3><a class="btn" href=${BASE + 'schemas'}>Zur Übersicht</a></div>`;
  const upd = (patch) => A.updateSchema(s.id, { ...patch, dirty: true });
  const sel = s.fields.find((x) => x.id === selId);
  const updField = (patch) => upd({ fields: s.fields.map((x) => (x.id === sel.id ? { ...x, ...patch, id: patch.key ?? x.id } : x)) });
  const addField = () => { let k = 'feld_' + (s.fields.length + 1); while (s.fields.some((x) => x.key === k)) k += '_'; const nf = sf(k, 'Neues Feld', 'text'); upd({ fields: [...s.fields, nf] }); setSelId(nf.id); setTab('fields'); };
  const docs = S.docs.filter((d) => d.schema === s.id);
  const sampleDoc = docs.find((d) => d.id === sample) || docs.find((d) => sel && d.fields.some((x) => x.key === sel.key && x.raw)) || docs[0];
  const sampleVal = sampleDoc && sel ? sampleDoc.fields.find((x) => x.key === sel.key) : null;
  const TABS = [['fields', 'Felder'], ['assign', 'Zuordnung'], ['quality', 'Qualität'], ['versions', 'Versionen']];
  const origin = s.catalog && market?.schemas.find((x) => x.id === s.catalog.id);
  const update = origin && origin.version > s.catalog.version ? origin : null;
  const diff = update ? catalogDiff(s, update) : null;
  const exportJson = () => { const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'docuvate-schema', version: 1, name: s.name, description: s.desc, icon: s.icon, draft: { ...toDraft(s), labelIds: [] }, labels: s.assign.labels }, null, 2)], { type: 'application/json' })); const el = Object.assign(document.createElement('a'), { href: url, download: s.name + '.dvschema.json' }); document.body.append(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: BASE + 'schemas' }, { t: s.name }]} />
  <div class="se-wrap">
    <div class="se-tabs" role="tablist">
      ${TABS.map(([k, l]) => html`<button key=${k} role="tab" aria-selected=${tab === k} class=${'rtab' + (tab === k ? ' on' : '')} onClick=${() => setTab(k)}>${l}</button>`)}
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
        ${s.dirty ? html`<span class="badge b-warn">Entwurf v${s.versions.length + 1}</span>` : s.active ? html`<span class="badge b-ok">v${s.version} aktiv</span>` : html`<span class="badge b-neutral">nicht aktiv</span>`}
        <button class="btn sm" onClick=${exportJson}><${Icon} n="download" s=${14} />Export</button>
        <button class="btn sm" disabled=${!s.fields.length} title="Für den Marktplatz einreichen" onClick=${() => setSubmitOpen(true)}><${Icon} n="share-2" s=${14} />Einreichen</button>
        <button class="btn sm primary" disabled=${!s.dirty || !s.fields.length} title=${!s.fields.length ? 'Mindestens ein Feld anlegen' : s.dirty ? '' : 'Keine Änderungen gegenüber der aktiven Version'} onClick=${() => A.activateSchema(s.id)}><${Icon} n="rocket" s=${14} />v${s.versions.length + 1} aktivieren</button>
      </span>
    </div>
    ${update ? html`<div class="se-update" role="status"><${Icon} n="sparkles" s=${15} c="var(--accent-h)" /><span>Der Marktplatz hat Version ${update.version} von „${update.name}“${diff.added.length ? ` mit ${diff.added.length} neuen Feld${diff.added.length === 1 ? '' : 'ern'}` : ''}.</span>
      <button class="btn sm" onClick=${() => setDiffOpen(!diffOpen)} aria-expanded=${diffOpen}>Änderungen</button><button class="btn sm primary" onClick=${() => A.applyCatalogUpdate(s.id, update)}>Aktualisieren</button>
      ${diffOpen ? html`<div class="se-diff">${diff.added.map((f) => html`<div key=${'a' + f.key}><span class="badge b-ok">neu</span> <b>${f.label}</b> <span class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}${f.description ? ' · ' + f.description : ''}</span></div>`)}${diff.renamed.map((f) => html`<div key=${'r' + f.key}><span class="badge b-neutral">umbenannt</span> ${s.fields.find((x) => x.key === f.key).name} → <b>${f.label}</b> <span class="muted">(Ihr Name bleibt)</span></div>`)}${!diff.added.length && !diff.renamed.length ? html`<div class="muted">Nur Beschreibungen geändert. Ihre Felder bleiben unverändert.</div>` : null}<div class="muted" style=${{ fontSize: 12 }}>Beim Aktualisieren kommen neue Felder dazu. Ihre eigenen Felder und Namen bleiben.</div></div>` : null}
    </div>` : null}
    <div class="se-body">${tab === 'assign' ? html`<${SchemaAssign} s=${s} upd=${upd} />` : tab === 'quality' ? html`<${SchemaQuality} s=${s} />` : tab === 'versions' ? html`<${SchemaVersions} s=${s} />`
    : html`<div class="se">
      <aside class="pane l" style=${{ width: 'auto' }} aria-label="Felder">
        <div class="pane-h">Felder<span class="r"><button class="icon-btn" style=${{ width: 24, height: 24 }} onClick=${addField} aria-label="Feld hinzufügen" title="Feld hinzufügen"><${Icon} n="plus" s=${15} /></button></span></div>
        <div style=${{ padding: 6 }}>${s.fields.map((x) => html`<button key=${x.id} class=${'ol-item' + (selId === x.id ? ' on' : '')} onClick=${() => setSelId(x.id)}><${Icon} n=${typeOf(x.type).icon} s=${14} />${x.name}${x.required ? html`<span class="req">*</span>` : null}</button>`)}</div>
      </aside>
      <section style=${{ overflow: 'auto', padding: '14px 18px' }}>
        ${!sel ? html`<div class="empty"><p>Legen Sie links ein Feld an.</p><button class="btn" onClick=${addField}>Feld hinzufügen</button></div>`
        : html`<${FieldDef} key=${sel.id} fl=${sel} keys=${s.fields.filter((x) => x !== sel).map((x) => x.key)} upd=${updField} onDelete=${() => { upd({ fields: s.fields.filter((x) => x !== sel) }); setSelId(s.fields.find((x) => x !== sel)?.id); }} />`}
      </section>
      <aside class="pane r" aria-label="Beispiel"><div class="pane-h">Beispiel und Beleg</div>
        <div style=${{ padding: 12, display: 'grid', gap: 10 }}>
          ${docs.length ? html`<select class="input" aria-label="Beispieldokument" value=${sampleDoc?.id} onChange=${(e) => setSample(e.target.value)}>${docs.map((d) => html`<option key=${d.id} value=${d.id}>${d.title}</option>`)}</select>
          <div style=${{ transform: 'scale(.52)', transformOrigin: 'top left', height: 400, width: 560 }}><${MiniPage} key=${sampleDoc.id} doc=${sampleDoc} highlight=${sel?.key} /></div>
          ${sel ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>„${sel.name}“ in diesem Dokument</div>${sampleVal?.raw ? html`<div class="crop"><mark>${sampleVal.raw}</mark></div><span class=${'badge ' + confTone(sampleVal.conf)}>${pct(sampleVal.conf)}</span>` : html`<p class="muted" style=${{ fontSize: 12 }}>Nicht gefunden. Markieren Sie die Stelle im Editor; die Markierung wird zum Lernbeispiel.</p><a class="btn sm" href=${BASE + 'doc/' + sampleDoc.id}>Im Editor öffnen</a>`}</div>` : null}`
          : html`<p class="muted" style=${{ fontSize: 12 }}>Noch kein Dokument mit diesem Schema. Weisen Sie unter „Zuordnung“ ein Label zu.</p>`}
        </div></aside>
    </div>`}</div>
  </div>${submitOpen && html`<${SubmitDialog} initialSchemaId=${s.id} categories=${market?.categories ?? []} onClose=${() => setSubmitOpen(false)} />`}
  </${Fragment}>`;
}

const SCHEMA_TYPES = ['text', 'date', 'decimal', 'currency'];
function FieldDef({ fl, keys, upd, onDelete }) {
  const [pos, setPos] = useState(''); const [neg, setNeg] = useState('');
  const keyTaken = keys.includes(fl.key);
  return html`<div style=${{ maxWidth: 640 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><input class="input" style=${{ fontSize: 16, fontWeight: 650, height: 34 }} value=${fl.name} onInput=${(e) => upd({ name: e.target.value })} aria-label="Feldname" /><button class="btn sm danger" onClick=${onDelete}><${Icon} n="trash-2" s=${14} />Entfernen</button></div>
    <div class="form-row"><label for="fd-desc">Bedeutung</label><textarea id="fd-desc" class="input" rows="2" placeholder="Was genau ist gemeint – und was nicht?" value=${fl.desc} onInput=${(e) => upd({ desc: e.target.value })}></textarea></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 6 }}>Datentyp</label><div class="typegrid">${FIELD_TYPES.filter((t) => SCHEMA_TYPES.includes(t.id)).map((t) => html`<button key=${t.id} class=${fl.type === t.id ? 'on' : ''} aria-pressed=${fl.type === t.id} onClick=${() => upd({ type: t.id, ...(fl.role && !fieldRoleFitsType(fl.role, t.id) ? { role: null } : {}) })}><${Icon} n=${t.icon} s=${14} />${t.id === 'decimal' ? 'Zahl' : t.label}</button>`)}</div></div>
    ${fl.type !== 'text' ? html`<div class="form-row"><label for="fd-role">Rolle</label><span style=${{ display: 'grid', gap: 4, minWidth: 0 }}><select id="fd-role" class="input" style=${{ maxWidth: 220 }} value=${fl.role || ''} onChange=${(e) => upd({ role: e.target.value || null })}><option value="">Keine</option>${SCHEMA_FIELD_ROLES.filter((r) => fieldRoleFitsType(r, fl.type)).map((r) => html`<option key=${r} value=${r}>${SCHEMA_FIELD_ROLE_LABELS[r]}</option>`)}</select><span class="muted" style=${{ fontSize: 12 }}>${isDateFieldRole(fl.role) ? 'Erscheint unter Fristen und im Kalender-Abo.' : fl.role ? 'Wird bei Fristen desselben Dokuments als Betrag angezeigt.' : 'Wofür der Wert steht. Der Typ bleibt für Erkennung und Prüfung zuständig.'}</span></span></div>` : null}
    <div class="form-row"><label>Pflicht</label><span style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><${Toggle} on=${fl.required} set=${(v) => upd({ required: v })} label="Pflichtfeld" /><span class="muted" style=${{ fontSize: 12 }}>${fl.required ? 'Fehlt der Wert, landet das Dokument in „Prüfen“.' : 'Optional.'}</span></span></div>
    <div class="form-row"><label>Als Filter</label><${Toggle} on=${!!fl.showInFilter} set=${(v) => upd({ showInFilter: v })} label="In Filtern anbieten" /></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 4 }}>Positive Beispiele</label><div><div class="ex">${fl.pos.map((p) => html`<span key=${p} class="chip">${p}<button aria-label="entfernen" style=${{ border: 0, background: 'none', color: 'inherit' }} onClick=${() => upd({ pos: fl.pos.filter((x) => x !== p) })}>×</button></span>`)}</div><input class="input" placeholder="Beispielwert, Enter" value=${pos} onInput=${(e) => setPos(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && pos.trim()) { upd({ pos: [...new Set([...fl.pos, pos.trim()])] }); setPos(''); } }} /></div></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 4 }}>Negative Beispiele</label><div><div class="ex">${fl.neg.map((p) => html`<span key=${p} class="chip">${p}<button aria-label="entfernen" style=${{ border: 0, background: 'none', color: 'inherit' }} onClick=${() => upd({ neg: fl.neg.filter((x) => x !== p) })}>×</button></span>`)}</div><input class="input" placeholder="Ähnlich, aber nicht gemeint, Enter" value=${neg} onInput=${(e) => setNeg(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter' && neg.trim()) { upd({ neg: [...new Set([...fl.neg, neg.trim()])] }); setNeg(''); } }} /></div></div>
    <p class="muted" style=${{ fontSize: 12 }}>Beispiele trainieren die semantische Erkennung. Schlüsselwörter oder reguläre Ausdrücke sind nicht nötig.</p>
    <details class="adv"><summary>Erweitert</summary>
      <div class="form-row"><label for="fd-key">Technischer Name</label><input id="fd-key" class="input" value=${fl.key} onInput=${(e) => upd({ key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} />${keyTaken ? html`<span class="muted" style=${{ color: 'var(--err)', fontSize: 12 }}>Name schon vergeben</span>` : null}</div>
      <p class="muted" style=${{ fontSize: 12 }}>Ändern Sie den technischen Namen nicht mehr, wenn Daten schon veröffentlicht sind: Revisionen verweisen darauf.</p>
    </details></div>`;
}
function SchemaAssign({ s, upd }) {
  const { S } = useApp();
  const [add, setAdd] = useState('');
  const tags = S.tags.filter((t) => !t.isInbox);
  return html`<div class="pad" style=${{ maxWidth: 780 }}>
    <h2 style=${{ fontSize: 16, margin: '0 0 6px' }}>Wann gilt dieses Schema?</h2><p class="muted" style=${{ marginTop: 0 }}>Dokumente mit einem dieser Labels erhalten das Schema. Ohne Label gilt es für alle Dokumente.</p>
    <div class="srow"><div><div class="n">Labels</div><div class="d">Labels vergeben Sie selbst oder bestätigen die Vorschläge im Eingang.</div></div>
      <div style=${{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>${s.assign.labelIds.map((id) => { const t = tags.find((x) => x.id === id); return html`<span key=${id} class="chip on">${t?.name ?? id}<button aria-label=${'Label entfernen: ' + (t?.name ?? '')} style=${{ border: 0, background: 'none', color: 'inherit' }} onClick=${() => upd({ assign: { ...s.assign, labelIds: s.assign.labelIds.filter((x) => x !== id), labels: s.assign.labels.filter((n) => n !== t?.name) } })}>×</button></span>`; })}
        <select class="input" style=${{ width: 180 }} aria-label="Label hinzufügen" value=${add} onChange=${(e) => { const t = tags.find((x) => x.id === e.target.value); if (t) upd({ assign: { ...s.assign, labelIds: [...s.assign.labelIds, t.id], labels: [...s.assign.labels, t.name] } }); setAdd(''); }}><option value="">Label hinzufügen …</option>${tags.filter((t) => !s.assign.labelIds.includes(t.id)).map((t) => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}</select></div></div>
    <p class="muted" style=${{ fontSize: 12 }}>Die Zuordnung gilt ab der nächsten aktivierten Version.</p></div>`;
}
function SchemaQuality({ s }) {
  const [q, setQ] = useState(null);
  useEffect(() => { if (!s.active) { setQ({ inactive: true }); return; } api(`/extraction-schemas/${s.id}/quality`).then(setQ).catch((e) => setQ({ error: e.message })); }, [s.id, s.version]);
  const bar = (v) => v == null ? html`<span class="muted">—</span>` : html`<span class="num" style=${{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span class="bar" style=${{ width: 70 }}><i style=${{ width: Math.round(v * 100) + '%', background: v >= 0.9 ? 'var(--ok)' : v >= 0.7 ? 'var(--warn)' : 'var(--err)' }}></i></span>${pct(v)}</span>`;
  return html`<div class="pad" style=${{ maxWidth: 900 }}>
    <h2 style=${{ fontSize: 16, margin: '0 0 6px' }}>Wie gut Docuvate dieses Schema liest</h2>
    <p class="muted" style=${{ marginTop: 0 }}>Gemessen nur an Ihren Entscheidungen: Bestätigt heißt richtig erkannt, korrigiert heißt falsch erkannt, ergänzt heißt übersehen. Ungeprüfte Werte zählen nicht.</p>
    ${!q ? html`<p class="muted">Wird berechnet …</p>` : q.inactive ? html`<p class="muted">Aktivieren Sie eine Version, dann wird gemessen.</p>` : q.error ? html`<div class="reason"><${Icon} n="triangle-alert" c="var(--err)" /><span>${q.error}</span></div>`
    : html`<section class="panel"><table class="grid"><thead><tr><th>Feld</th><th class="r">Mit Wert</th><th class="r">Bestätigt</th><th class="r">Korrigiert</th><th class="r">Ergänzt</th><th>Genauigkeit</th><th>Abdeckung</th></tr></thead><tbody>
      ${q.fields.map((f) => html`<tr key=${f.key}><td>${f.label}</td><td class="r num">${f.withValue} / ${q.documents}</td><td class="r num">${f.confirmed}</td><td class="r num">${f.corrected}</td><td class="r num">${f.added}</td><td>${bar(f.accuracy)}</td><td>${bar(f.coverage)}</td></tr>`)}
    </tbody></table></section>
    <p class="muted" style=${{ fontSize: 12 }}>${q.documents} Dokumente${q.truncated ? ' (die neuesten 500)' : ''} · Version ${q.schemaVersion}. Werte unter der Konfidenzschwelle landen immer in „Prüfen“.</p>`}
  </div>`;
}

function SchemaVersions({ s }) {
  const { A } = useApp();
  return html`<div class="pad" style=${{ maxWidth: 780 }}><h2 style=${{ fontSize: 16, margin: '0 0 10px' }}>Versionen</h2><section class="panel">
    ${s.dirty ? html`<div class="task"><div class="ti" style=${{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><${Icon} n="pencil" /></div><div><div class="tt">v${s.versions.length + 1} · Entwurf</div><div class="td">Änderungen gegenüber der aktiven Version; erst „aktivieren“ wirkt auf Dokumente.</div></div></div>` : null}
    ${s.versions.length ? s.versions.map((v) => html`<div key=${v.v} class="task"><div class="ti" style=${{ background: v.active ? 'var(--ok-soft)' : 'var(--elev)', color: v.active ? 'var(--ok)' : 'var(--muted)' }}><${Icon} n=${v.active ? 'circle-check' : 'history'} /></div><div><div class="tt">Version ${v.v}${v.active ? ' · aktiv' : ''}</div><div class="td">${fmtDate(v.date)}${v.note ? ' · ' + v.note : ''}</div></div>${v.active ? null : html`<button class="btn sm" onClick=${() => A.activateVersion(s.id, v.v)}>Diese Version aktivieren</button>`}</div>`)
      : html`<p class="muted" style=${{ padding: 12 }}>Noch keine Version. Aktivieren Sie den Entwurf, damit Docuvate danach sucht.</p>`}
  </section></div>`;
}

/* Schema from example documents: proposes the fields Docuvate already finds in the chosen
 * documents (with how often and example values); the person picks, names and activates. */
function SchemaWizard() {
  const { S, A } = useApp();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const [name, setName] = useState('');
  const [props, setProps] = useState([]);
  const [busy, setBusy] = useState(false);
  const cands = S.docs.filter((d) => !['failed', 'queued', 'processing', 'uploaded'].includes(d.state));
  const analyse = () => {
    const by = new Map();
    for (const d of S.docs.filter((x) => picked.includes(x.id))) {
      for (const f of d.api?.extraction?.fields ?? []) {
        const key = f.key.replace(/^(global|suggestion):/, ''); const v = String(f.value ?? '').trim(); if (!v) continue;
        const e = by.get(key) ?? { key, seen: new Set(), values: [], conf: [] };
        e.seen.add(d.id); if (e.values.length < 5 && !e.values.includes(v)) e.values.push(v); if (f.confidence != null) e.conf.push(f.confidence);
        by.set(key, e);
      }
    }
    const known = new Map(S.schemas.flatMap((x) => x.fields).map((f) => [f.key, f]));
    setProps([...by.values()].sort((x, y) => y.seen.size - x.seen.size).map((e) => {
      const k = known.get(e.key); const num = e.values.every((v) => /\d/.test(v) && /^[^A-Za-z]*$/.test(v.replace(/EUR|CHF|USD|GBP/g, '')));
      return { id: e.key, key: e.key, name: k?.name ?? e.key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), type: k?.type ?? (num ? (e.values.some((v) => /€|EUR|CHF|\$|£/.test(v)) ? 'currency' : 'decimal') : 'text'), seen: e.seen.size, conf: e.conf.length ? e.conf.reduce((p, c) => p + c, 0) / e.conf.length : null, values: e.values, st: e.seen.size * 2 >= picked.length ? 'ok' : 'open' };
    }));
    setStep(1);
  };
  const create = async () => {
    setBusy(true);
    const fields = props.filter((p) => p.st === 'ok').map((p) => ({ ...sf(p.key, p.name, p.type), pos: p.values.slice(0, 3) }));
    const id = await A.newSchema(name.trim() || 'Neues Schema', 'file-text', { desc: `Aus ${picked.length} Beispieldokumenten.`, fields, assign: { labelIds: [] } });
    setBusy(false); if (id) nav('schema/' + id + '/assign');
  };
  const STEPS = ['Beispiele wählen', 'Felder prüfen'];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: BASE + 'schemas' }, { t: 'Aus Beispielen' }]} /><div class="content"><div class="pad" style=${{ maxWidth: 980 }}>
    <div class="steps">${STEPS.map((l, i) => html`<span key=${l} class=${i === step ? 'on' : i < step ? 'done' : ''}>${i < step ? html`<${Icon} n="check" s=${12} />` : html`<b class="num">${i + 1}</b>`} ${l}</span>`)}</div>
    ${step === 0 ? html`<div class="ph"><div><h1 style=${{ fontSize: 17 }}>Wählen Sie 3–10 typische Dokumente</h1><p>Docuvate schlägt die Felder vor, die es in diesen Dokumenten bereits findet. Je unterschiedlicher die Layouts, desto besser.</p></div><div class="act"><button class="btn primary" disabled=${picked.length < 1} onClick=${analyse}>Weiter (${picked.length})</button></div></div>
      ${cands.length ? html`<section class="panel">${cands.map((d) => html`<label key=${d.id} class="task" style=${{ cursor: 'pointer' }}><input type="checkbox" checked=${picked.includes(d.id)} onChange=${() => setPicked(picked.includes(d.id) ? picked.filter((x) => x !== d.id) : [...picked, d.id])} /><div><div class="tt">${d.title}</div><div class="td">${d.from} · ${fmtDate(d.date)}${d.schema ? ' · Schema ' + (SCHEMAS.find((x) => x.id === d.schema)?.name ?? '') : ''}</div></div></label>`)}</section>` : html`<div class="empty"><h3>Noch keine analysierten Dokumente</h3><p>Importieren Sie zuerst Beispiele.</p></div>`}`
    : html`<div class="ph"><div><h1 style=${{ fontSize: 17 }}>Vorgeschlagene Felder</h1><p>Übernehmen Sie, was zur Dokumentart gehört. Fehlende Felder legen Sie danach im Schema an und markieren sie im Editor.</p></div><div class="act"><button class="btn" onClick=${() => setStep(0)}>Zurück</button></div></div>
      <div class="form-row"><label for="wz-name">Name</label><input id="wz-name" class="input" placeholder="z. B. Lieferschein" value=${name} onInput=${(e) => setName(e.target.value)} /></div>
      ${props.length ? html`<section class="panel"><table class="grid"><thead><tr><th></th><th>Feld</th><th>Typ</th><th class="r">Gefunden</th><th>Beispiele</th></tr></thead><tbody>
        ${props.map((p) => html`<tr key=${p.id}><td><input type="checkbox" aria-label=${'Übernehmen: ' + p.name} checked=${p.st === 'ok'} onChange=${() => setProps(props.map((x) => (x.id === p.id ? { ...x, st: x.st === 'ok' ? 'open' : 'ok' } : x)))} /></td>
          <td><input class="input" aria-label="Feldname" value=${p.name} onInput=${(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} /></td>
          <td><select class="input" aria-label="Typ" value=${p.type} onChange=${(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, type: e.target.value } : x)))}>${FIELD_TYPES.filter((t) => SCHEMA_TYPES.includes(t.id)).map((t) => html`<option key=${t.id} value=${t.id}>${t.id === 'decimal' ? 'Zahl' : t.label}</option>`)}</select></td>
          <td class="r num">${p.seen} / ${picked.length}</td><td class="muted" style=${{ fontSize: 12 }}>${p.values.join(' · ')}</td></tr>`)}
      </tbody></table></section>` : html`<div class="empty"><h3>Keine Felder gefunden</h3><p>In diesen Dokumenten erkennt Docuvate noch keine Werte. Legen Sie ein leeres Schema an und markieren Sie die Felder im Editor.</p></div>`}
      <div style=${{ marginTop: 12 }}><button class="btn primary" disabled=${busy} onClick=${create}>${busy ? 'Wird angelegt …' : 'Schema anlegen'}</button></div>`}
  </div></div></${Fragment}>`;
}

/* ---------- data views ---------- */
let VIEWS = {};
const curOf = (text) => { const m = String(text).match(/€|EUR|CHF|USD|\$|£|GBP/); return m ? { '€': 'EUR', $: 'USD', '£': 'GBP' }[m[0]] || m[0] : null; };
function DataViews({ sub }) {
  const { A } = useApp();
  const vid = VIEWS[sub] ? sub : Object.keys(VIEWS)[0];
  const [layer, setLayer] = useState('current');
  const [data, setData] = useState(null);
  const [onlyConf, setOnlyConf] = useState(false);
  const [group, setGroup] = useState('');
  const [sel, setSel] = useState([]);
  const [revOf, setRevOf] = useState(null);
  const [revs, setRevs] = useState(null);
  const load = () => { if (!vid) return; setData(null); api(`/extraction-schemas/${vid}/data?layer=${layer}`).then(setData).catch((e) => setData({ error: e.message })); };
  useEffect(() => { setSel([]); load(); }, [vid, layer]);
  useEffect(() => { if (!revOf) return; setRevs(null); api(`/extraction-schemas/${vid}/data/${revOf}/revisions`).then((r) => setRevs(r.items)).catch(() => setRevs([])); }, [revOf]);
  if (!vid) return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="table-2" s=${22} /></div><h3>Noch keine Datenansicht</h3><p>Jedes aktive Schema bekommt automatisch eine Datenansicht.</p><a class="btn primary" href=${BASE + 'schemas'}>Schema anlegen</a></div></div></${Fragment}>`;
  const v = VIEWS[vid];
  const cols = data?.columns ?? [];
  const rows = (data?.rows ?? []).filter((r) => !onlyConf || cols.every((c) => !r.values[c.key] || r.values[c.key].confirmed));
  const groupCols = cols.filter((c) => c.fieldType === 'text');
  const groups = group ? [...new Set(rows.map((r) => r.values[group]?.text || '—'))] : [null];
  const moneyCols = cols.filter((c) => c.fieldType === 'currency' || c.fieldType === 'decimal');
  const sums = (list, key) => { const m = {}; for (const r of list) { const c = r.values[key]; if (c?.numeric == null) continue; const u = curOf(c.text) || '?'; m[u] = (m[u] || 0) + c.numeric; } return Object.entries(m).map(([u, x]) => (u === '?' ? fmtNum(x, 2) : fmtMoney(x, u))).join(' · ') || '—'; };
  const exportCsv = () => downloadCsv(`${v.name}.csv`, ['Dokument', ...cols.map((c) => c.label), 'Revision', 'Beleg'], rows.map((r) => [r.title, ...cols.map((c) => r.values[c.key]?.text ?? ''), r.publishedRevision ?? '', location.origin + BASE + '#doc/' + r.documentId]));
  const publish = async () => { const ids = sel.length ? sel : rows.map((r) => r.documentId); if (!ids.length) return; try { await Api.publishRows(vid, ids); A.toast(`${ids.length} ${ids.length === 1 ? 'Revision' : 'Revisionen'} veröffentlicht.`); setSel([]); load(); } catch (e) { A.toast('Nicht veröffentlicht: ' + e.message); } };
  const cell = (r, c) => { const x = r.values[c.key]; if (!x) return html`<span class="muted">—</span>`; return html`<span class=${'num' + (x.confirmed ? '' : x.confidence != null && x.confidence < 0.85 ? ' unsure' : '')} title=${x.confirmed ? 'bestätigt' : x.confidence != null ? 'Konfidenz ' + pct(x.confidence) : ''}>${x.text}${x.confirmed ? html` <${Icon} n="check" s=${11} c="var(--ok)" />` : null}</span>`; };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten', href: BASE + 'data' }, { t: v.name }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="lib">
    <aside class="tree" aria-label="Ansichten">${Object.entries(VIEWS).map(([k, x]) => html`<button key=${k} class=${'node' + (k === vid ? ' on' : '')} onClick=${() => nav('data/' + k)}><${Icon} n=${x.icon} s=${15} />${x.name}</button>`)}
      <p class="muted" style=${{ fontSize: 12, padding: '6px 8px' }}>Jedes aktive Schema hat eine Ansicht.</p></aside>
    <div class="libmain">
      <div class="cmdbar">
        <div class="seg" role="group" aria-label="Datenstand">${[['current', 'Aktuell'], ['published', 'Veröffentlicht']].map(([k, l]) => html`<button key=${k} class=${layer === k ? 'on' : ''} onClick=${() => setLayer(k)}>${l}</button>`)}</div>
        <label style=${{ display: 'flex', alignItems: 'center', gap: 6 }}><${Toggle} on=${onlyConf} set=${setOnlyConf} label="Nur vollständig bestätigte" /><span>Nur bestätigt</span></label>
        <select class="input" style=${{ width: 180 }} value=${group} onChange=${(e) => setGroup(e.target.value)} aria-label="Gruppieren"><option value="">Nicht gruppiert</option>${groupCols.map((c) => html`<option key=${c.key} value=${c.key}>Nach ${c.label}</option>`)}</select>
        <span class="grow"></span>
        ${data && !data.error ? html`<span class="muted">Schema ${data.schemaName} v${data.schemaVersion}</span>` : null}
        ${layer === 'current' ? html`<button class="btn" onClick=${publish} disabled=${!rows.length}><${Icon} n="send" />${sel.length ? `${sel.length} veröffentlichen` : 'Alle veröffentlichen'}</button>` : null}
        <button class="btn" onClick=${exportCsv} disabled=${!rows.length}><${Icon} n="download" />Export</button>
      </div>
      <div class="libbody">
        ${!data ? html`<p class="muted" style=${{ padding: 16 }}>Wird geladen …</p>` : data.error ? html`<div class="reason" style=${{ margin: 16 }}><${Icon} n="triangle-alert" c="var(--err)" /><span>Daten konnten nicht geladen werden: ${data.error}</span></div>`
        : !rows.length ? html`<div class="empty"><div class="ico"><${Icon} n="table-2" s=${22} /></div><h3>${layer === 'published' ? 'Noch nichts veröffentlicht' : 'Noch keine Daten'}</h3><p>${layer === 'published' ? 'Veröffentlichte Revisionen sind unveränderlich und erscheinen hier.' : `Dokumente mit dem Schema „${v.name}“ erscheinen hier, sobald sie analysiert sind.`}</p></div>`
        : html`<table class="grid"><thead><tr>${layer === 'current' ? html`<th style=${{ width: 32 }}><input type="checkbox" aria-label="Alle auswählen" checked=${sel.length === rows.length} onChange=${(e) => setSel(e.target.checked ? rows.map((r) => r.documentId) : [])} /></th>` : null}<th>Dokument</th>${cols.map((c) => html`<th key=${c.key} class=${moneyCols.includes(c) ? 'r' : ''}>${c.label}</th>`)}<th>Revision</th></tr></thead>
          <tbody>${groups.map((g) => { const list = g == null ? rows : rows.filter((r) => (r.values[group]?.text || '—') === g); return html`<${Fragment} key=${g ?? 'all'}>${g != null ? html`<tr class="grp-h"><td colSpan=${cols.length + 3}><b>${g}</b> <span class="muted">${list.length}</span></td></tr>` : null}
            ${list.map((r) => html`<tr key=${r.documentId}>${layer === 'current' ? html`<td><input type="checkbox" aria-label=${'Auswählen: ' + r.title} checked=${sel.includes(r.documentId)} onChange=${() => setSel(sel.includes(r.documentId) ? sel.filter((x) => x !== r.documentId) : [...sel, r.documentId])} /></td>` : null}<td><a href=${BASE + 'doc/' + r.documentId}>${r.title}</a></td>${cols.map((c) => html`<td key=${c.key} class=${moneyCols.includes(c) ? 'r' : ''}>${cell(r, c)}</td>`)}<td><button class="btn sm ghost" onClick=${() => setRevOf(r.documentId)}>${r.publishedRevision ? 'v' + r.publishedRevision : '—'}${r.changedSincePublished ? html` <span class="badge b-warn">geändert</span>` : null}</button></td></tr>`)}
            ${moneyCols.length ? html`<tr class="sum"><td colSpan=${layer === 'current' ? 2 : 1}><span class="muted">Summe${g != null ? ' ' + g : ''}</span></td>${cols.map((c) => html`<td key=${c.key} class="r num">${moneyCols.includes(c) ? sums(list, c.key) : ''}</td>`)}<td></td></tr>` : null}</${Fragment}>`; })}</tbody></table>`}
      </div>
    </div>
  </div></div>
  ${revOf && html`<div class="drawer" role="dialog" aria-label="Revisionen"><div class="dh"><${Icon} n="git-commit-horizontal" />Revisionen<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => setRevOf(null)}><${Icon} n="x" /></button></div>
    <div class="db">${!revs ? html`<p class="muted">Wird geladen …</p>` : !revs.length ? html`<p class="muted">Noch keine veröffentlichte Revision. Veröffentlichen ist ein bewusster Schritt; danach ist die Revision unveränderlich.</p>` : revs.map((x) => html`<div key=${x.revision} class="task" style=${{ padding: '8px 0' }}><div><div class="tt">Revision ${x.revision} · Schema v${x.schemaVersion}</div><div class="td">${x.publishedAt ? new Date(x.publishedAt).toLocaleString('de-DE') : ''}</div></div></div>`)}</div></div>`}
  </${Fragment}>`;
}

/* ---------- connectors ---------- */
const PLUGIN_ICON = { gmail: 'mail', outlook: 'mail', imap: 'inbox', paperless: 'archive', home_assistant: 'house', amazon_s3: 'cloud', sftp_fetch: 'server' };
const pluginName = (p) => t(p.labelKey) || p.id;
const OPTION_FIELDS = { security: [['tls', 'connectors.plugins.imap.securityTls'], ['starttls', 'connectors.plugins.imap.securityStarttls']], after_import: [['delete', 'connectors.plugins.sftpFetch.afterImportDelete'], ['move', 'connectors.plugins.sftpFetch.afterImportMove']] };

const FIELD_LABEL = { target_folder_id: 'Zielordner', label_ids: 'Labels' };
/* Gmail: Google only accepts OAuth or an app password; the app password works without any server setup. */
const GMAIL_PRESET = {
  title: 'Google Mail',
  description: 'Anhänge aus Gmail importieren, mit Ihrer Gmail-Adresse und einem App-Passwort.',
  hidden: { host: 'imap.gmail.com', port: '993', security: 'tls' },
  label: { username: 'Gmail-Adresse', password: 'App-Passwort', folder: 'Label (optional)' },
  placeholder: { username: 'name@gmail.com', password: 'xxxx xxxx xxxx xxxx', folder: 'leer: Posteingang' },
  type: { username: 'email' },
  name: (v) => 'Google Mail · ' + String(v.username || '').trim(),
};
const FIELD_HELP = { host_key_fingerprint: 'Fingerabdruck (SHA-256) des Hostschlüssels. Holen Sie ihn vom Server und vergleichen Sie ihn mit dem, den Ihr Server anzeigt.', label_ids: 'Diese Labels erhalten importierte Dokumente.' };
/* Google/Microsoft client credentials, entered by an administrator when the server has none (or to replace them). */
function OAuthAppForm({ plugin, onSaved }) {
  const { A } = useApp();
  const provider = plugin.id;
  const [v, setV] = useState({ clientId: '', clientSecret: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const oauth = plugin.auth.oauth;
  const steps = provider === 'gmail'
    ? [html`In der <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">Google Cloud Console</a> die Gmail API aktivieren und eine OAuth-Client-ID vom Typ „Webanwendung“ anlegen.`, 'Die Weiterleitungs-URI unten als autorisierte Weiterleitungs-URI eintragen.', 'Client-ID und Client-Secret hier einfügen.']
    : [html`In <a href="https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noreferrer">Microsoft Entra</a> eine App-Registrierung anlegen (Kontotypen: alle Organisationen und persönliche Konten).`, 'Plattform „Web“ mit der Weiterleitungs-URI unten hinzufügen, Berechtigung Mail.Read und offline_access erteilen.', 'Unter „Zertifikate und Geheimnisse“ ein Secret erstellen, dann Client-ID und Secret hier einfügen.'];
  async function save(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try { await api(`/connectors/oauth/apps/${provider}`, { method: 'PUT', body: { clientId: v.clientId.trim(), clientSecret: v.clientSecret.trim() } }); A.toast('Zugangsdaten gespeichert.'); onSaved(); }
    catch (e2) { setError(errorText(e2, 'Nicht gespeichert: ' + e2.message)); }
    setBusy(false);
  }
  async function remove() { try { await api(`/connectors/oauth/apps/${provider}`, { method: 'DELETE' }); A.toast('Zugangsdaten entfernt.'); onSaved(); } catch (e2) { A.toast('Nicht entfernt: ' + e2.message); } }
  return html`<form onSubmit=${save} class="cs-form" style=${{ display: 'grid', gap: 10 }}>
    <div class="reason"><${Icon} n="shield" /><span>Einmalig für diesen Server, als Administration. Danach melden sich alle Nutzer nur noch mit ihrem ${provider === 'gmail' ? 'Google' : 'Microsoft'}-Konto an.</span></div>
    <ol class="steps">${steps.map((x, i) => html`<li key=${i}>${x}</li>`)}</ol>
    <div class="field-copy"><label for="oa-uri">Weiterleitungs-URI</label><div><input id="oa-uri" class="input num" readOnly value=${oauth.redirectUri || ''} onFocus=${(e) => e.target.select()} /><button type="button" class="btn sm" onClick=${() => navigator.clipboard?.writeText(oauth.redirectUri || '').then(() => A.toast('Kopiert.'))}><${Icon} n="copy" s=${13} />Kopieren</button></div></div>
    <div class="form-row"><label for="oa-id">Client-ID *</label><input id="oa-id" class="input" required autocomplete="off" value=${v.clientId} onInput=${(e) => setV({ ...v, clientId: e.target.value })} /></div>
    <div class="form-row"><label for="oa-secret">Client-Secret *</label><input id="oa-secret" class="input" type="password" required autocomplete="new-password" value=${v.clientSecret} onInput=${(e) => setV({ ...v, clientSecret: e.target.value })} /></div>
    ${error && html`<p class="signin-error" role="alert">${error}</p>`}
    <div style=${{ display: 'flex', gap: 6 }}><button class="btn primary" disabled=${busy}>Speichern</button>${oauth.source === 'app' ? html`<button type="button" class="btn danger" onClick=${remove}>Entfernen</button>` : null}</div>
  </form>`;
}

function ConnectorSetup({ plugin: initial, admin, onDone, onClose }) {
  const { S, A } = useApp();
  const [plugin, setPlugin] = useState(initial);
  const [editApp, setEditApp] = useState(false);
  const preset = plugin.preset ?? null;
  const reloadPlugin = () => api('/connectors/plugins/' + plugin.id).then((p) => { setPlugin(p); setEditApp(false); }).catch((e) => A.toast(e.message));
  const fields = (plugin.auth?.fields ?? []).filter((f) => !(preset && f.key in preset.hidden));
  const title = preset?.title ?? pluginName(plugin);
  const [name, setName] = useState(pluginName(plugin));
  const [vals, setVals] = useState(() => ({ ...Object.fromEntries(fields.map((f) => [f.key, !preset && f.placeholderKey && f.type !== 'password' && f.required ? (t(f.placeholderKey) ?? '') : ''])), ...(preset?.hidden ?? {}) }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const oauth = plugin.auth?.strategy === 'oauth2';
  const set = (k, v) => setVals((x) => ({ ...x, [k]: v }));
  async function probe() {
    setBusy(true); setError(null);
    try { const r = await api('/connectors/plugins/sftp_fetch/probe-host-key', { method: 'POST', body: { host: vals.host, port: Number(vals.port || 22), username: vals.username } }); set('host_key_fingerprint', r.hostKeyFingerprintSha256); }
    catch (e) { setError(errorText(e, 'Der Server antwortet nicht oder ist nicht erlaubt.')); }
    setBusy(false);
  }
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      if (oauth) { const r = await api(`/connectors/oauth/${plugin.id}/start`, { method: 'POST', body: { displayName: name, accountHint: vals.account_hint || undefined, settings: Object.fromEntries(['folder', 'import_since', 'target_folder_id', 'label_ids'].map((k) => [k, vals[k]]).filter(([, v]) => String(v || '').trim())) } }); location.assign(r.authorizationUrl); return; }
      const credentials = Object.fromEntries(Object.entries(vals).filter(([, v]) => String(v).trim() !== ''));
      await api('/connectors/installations', { method: 'POST', body: { pluginId: plugin.id, displayName: preset ? preset.name(vals) : name.trim() || pluginName(plugin), credentials } });
      A.toast(`${title} verbunden.`); onDone();
    } catch (e2) { setError(errorText(e2, 'Verbindung fehlgeschlagen: ' + e2.message)); }
    setBusy(false);
  }
  const notConfigured = oauth && plugin.auth.oauth && !plugin.auth.oauth.configured;
  const fieldLabel = (f) => preset?.label[f.key] ?? FIELD_LABEL[f.key] ?? t(f.labelKey) ?? f.key;
  const fieldPlaceholder = (f) => preset?.placeholder[f.key] ?? (f.placeholderKey ? t(f.placeholderKey) ?? '' : '');
  return html`<div class="drawer" role="dialog" aria-label=${title + ' einrichten'}><div class="dh"><${Icon} n=${preset ? 'mail' : PLUGIN_ICON[plugin.id] ?? 'plug'} />${title}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${onClose}><${Icon} n="x" /></button></div>
    <form class="db cs-form" onSubmit=${submit}>
      <p class="muted" style=${{ marginTop: 0 }}>${preset?.description ?? t(plugin.descriptionKey)}</p>
      ${preset ? html`<div class="reason" style=${{ marginBottom: 12 }}><${Icon} n="key-round" /><span>Google erlaubt fremden Programmen kein normales Passwort mehr. Schalten Sie die <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noreferrer">Bestätigung in zwei Schritten</a> ein und erstellen Sie unter <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">App-Passwörter</a> eines für Docuvate. Es hat 16 Zeichen.</span></div>` : null}
      ${notConfigured ? (admin ? html`<${OAuthAppForm} plugin=${plugin} onSaved=${reloadPlugin} />` : html`<div class="reason"><${Icon} n="info" /><span>Diese Anmeldung ist auf diesem Server noch nicht freigeschaltet. Bitten Sie die Administration, die Zugangsdaten von ${plugin.id === 'gmail' ? 'Google' : 'Microsoft'} unter Konnektoren zu hinterlegen.${plugin.id === 'outlook' ? ' Microsoft lässt fremde Programme seit September 2024 nur noch über diese Anmeldung zu, nicht mit Passwort.' : ''}</span></div>`)
      : oauth && editApp ? html`<${OAuthAppForm} plugin=${plugin} onSaved=${reloadPlugin} />`
      : html`${preset ? null : html`<div class="form-row"><label for="cs-name">Name</label><input id="cs-name" class="input" required value=${name} onInput=${(e) => setName(e.target.value)} /></div>`}
        ${fields.map((f) => html`<div key=${f.key} class="form-row" style=${{ alignItems: 'start' }}><label for=${'cs-' + f.key}>${fieldLabel(f)}${f.required ? ' *' : ''}</label><div>
          ${f.key === 'target_folder_id' ? html`<select id=${'cs-' + f.key} class="input" value=${vals[f.key] || 'all'} onChange=${(e) => set(f.key, e.target.value === 'all' ? '' : e.target.value)}>${FOLDERS.map((x) => html`<option key=${x.id} value=${x.id}>${x.id === 'all' ? 'Kein Ordner' : x.name}</option>`)}</select>`
          : f.key === 'label_ids' ? html`<div style=${{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>${S.tags.filter((x) => !x.isInbox).map((x) => { const on = String(vals[f.key] || '').split(',').includes(x.id); return html`<button type="button" key=${x.id} class=${'chip' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => { const ids = String(vals[f.key] || '').split(',').filter(Boolean); set(f.key, (on ? ids.filter((i) => i !== x.id) : [...ids, x.id]).join(',')); }}>${x.name}</button>`; })}</div>`
          : OPTION_FIELDS[f.key] ? html`<select id=${'cs-' + f.key} class="input" value=${vals[f.key]} onChange=${(e) => { set(f.key, e.target.value); if (f.key === 'security' && ['993', '143', ''].includes(String(vals.port || ''))) set('port', e.target.value === 'tls' ? '993' : '143'); }}>${OPTION_FIELDS[f.key].map(([v, k]) => html`<option key=${v} value=${v}>${t(k)}</option>`)}</select>`
          : f.key === 'private_key' ? html`<textarea id=${'cs-' + f.key} class="input" rows="3" autocomplete="off" spellcheck="false" value=${vals[f.key]} onInput=${(e) => set(f.key, e.target.value)}></textarea>`
          : html`<input id=${'cs-' + f.key} class="input" type=${f.type === 'password' ? 'password' : (preset?.type[f.key] ?? f.type) === 'email' ? 'email' : 'text'} autocomplete=${f.secret ? 'new-password' : 'off'} required=${f.required && !(f.key === 'host_key_fingerprint')} placeholder=${fieldPlaceholder(f)} value=${vals[f.key]} onInput=${(e) => set(f.key, e.target.value)} />`}
          ${f.key === 'host_key_fingerprint' ? html`<button type="button" class="btn sm" style=${{ marginTop: 6 }} disabled=${busy || !vals.host || !vals.username} onClick=${probe}>Fingerabdruck vom Server holen</button>` : null}
          ${!preset && (FIELD_HELP[f.key] || f.helpKey) ? html`<div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>${FIELD_HELP[f.key] ?? t(f.helpKey)}</div>` : null}</div></div>`)}
        ${error && html`<p class="signin-error" role="alert">${error}</p>`}
        <button class="btn primary" disabled=${busy || (plugin.id === 'sftp_fetch' && !vals.host_key_fingerprint)}>${oauth ? 'Anmelden und verbinden' : busy ? 'Wird geprüft …' : 'Verbinden'}</button>
        ${oauth && admin ? html`<button type="button" class="btn ghost sm" onClick=${() => setEditApp(true)}>Client-Zugangsdaten ändern</button>` : null}
        ${preset && plugin.oauthAlternative?.auth?.oauth?.configured ? html`<button type="button" class="btn ghost sm" onClick=${() => setPlugin(plugin.oauthAlternative)}>Stattdessen mit Google anmelden</button>` : null}
        ${plugin.category === 'mail' || ['gmail', 'outlook', 'imap'].includes(plugin.id) ? html`<p class="muted" style=${{ fontSize: 12, margin: 0 }}>Docuvate liest nur neue Mails ab dem Verbindungsdatum und nur deren Anhänge. Nachrichten werden nie verändert oder gelöscht. Sie können beliebig viele Postfächer verbinden.</p>` : null}
        ${plugin.id === 'sftp_fetch' ? html`<p class="muted" style=${{ fontSize: 12 }}>Docuvate verbindet sich nur mit öffentlich erreichbaren Servern und prüft den Fingerabdruck bei jeder Verbindung.</p>` : null}`}
    </form></div>`;
}

function SftpInbox() {
  const { A } = useApp();
  const [server, setServer] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [form, setForm] = useState(null);
  const [created, setCreated] = useState(null);
  const [armed, setArmed] = useState(null);
  const [events, setEvents] = useState({});
  const load = () => { api('/sftp-ingress/server').then(setServer).catch(() => setServer({})); api('/sftp-ingress/accounts').then((r) => setAccounts(r.items ?? r.accounts ?? [])).catch(() => setAccounts([])); };
  useEffect(load, []);
  const available = server && server.host && server.host !== 'localhost';
  async function create(e) {
    e.preventDefault();
    try {
      const r = await api('/sftp-ingress/accounts', { method: 'POST', body: { displayName: form.name.trim(), username: form.username.trim() || undefined, folderId: form.folder !== 'all' ? form.folder : null, labelIds: form.labels } });
      setCreated(r); setForm(null); load();
    } catch (err) { A.toast(errorText(err, 'Zugang nicht angelegt: ' + err.message)); }
  }
  async function revoke(a) {
    if (armed !== a.id) { setArmed(a.id); return; }
    setArmed(null);
    try { await api(`/sftp-ingress/accounts/${a.id}`, { method: 'DELETE' }); A.toast(`Zugang „${a.displayName}“ gesperrt.`); load(); } catch (err) { A.toast('Nicht gesperrt: ' + err.message); }
  }
  const showEvents = async (a) => { if (events[a.id]) { setEvents({ ...events, [a.id]: null }); return; } const r = await api(`/sftp-ingress/accounts/${a.id}/events?limit=20`).catch(() => ({ events: [] })); setEvents({ ...events, [a.id]: r.events ?? [] }); };
  const copy = (v) => navigator.clipboard?.writeText(v).then(() => A.toast('Kopiert.'));
  return html`<${Fragment}>
    <div class="section-t">${t('sftpIngress.title') ?? 'Scanner-Eingang (SFTP)'}</div>
    ${!server ? html`<p class="muted">Wird geladen …</p>` : !available ? html`<p class="muted" style=${{ marginBottom: 18 }}>Der Scanner-Eingang ist auf diesem Server noch nicht freigeschaltet. Scanner können bis dahin über einen eigenen SFTP-Server angebunden werden („SFTP-Server abholen“).</p>`
    : html`<section class="panel" style=${{ marginBottom: 18 }}>
      <div class="srow" style=${{ padding: 12 }}><div><div class="n">Server</div><div class="d num">${server.host}:${server.port}${server.hostKeyFingerprintSha256 ? ' · ' + server.hostKeyFingerprintSha256 : ''}</div></div><button class="btn sm" onClick=${() => setForm({ name: '', username: '', folder: 'all', labels: [] })}><${Icon} n="plus" s=${14} />Zugang anlegen</button></div>
      ${created ? html`<div class="reason" style=${{ margin: 12 }}><${Icon} n="key-round" /><span>Zugang „${created.account.displayName}“: Benutzer <b class="num">${created.account.username}</b>${created.passwordPlain ? html`, Passwort <b class="num">${created.passwordPlain}</b> <button class="btn sm" onClick=${() => copy(created.passwordPlain)}>Kopieren</button>` : null}. Das Passwort wird nur jetzt angezeigt.</span><button class="icon-btn" aria-label="Schließen" onClick=${() => setCreated(null)}><${Icon} n="x" /></button></div>` : null}
      ${form ? html`<form style=${{ padding: 12, display: 'grid', gap: 6, borderTop: '1px solid var(--border-soft)' }} onSubmit=${create}>
        <div class="form-row"><label for="si-name">Name</label><input id="si-name" class="input" required placeholder="z. B. Drucker Büro" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div class="form-row"><label for="si-user">Benutzername</label><input id="si-user" class="input" pattern="[a-z0-9][a-z0-9._-]{2,53}" placeholder="optional, sonst automatisch" value=${form.username} onInput=${(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} /></div>
        <div class="form-row"><label for="si-folder">Ordner</label><select id="si-folder" class="input" value=${form.folder} onChange=${(e) => setForm({ ...form, folder: e.target.value })}>${FOLDERS.map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select></div>
        <div style=${{ display: 'flex', gap: 6 }}><button class="btn primary">Anlegen</button><button type="button" class="btn" onClick=${() => setForm(null)}>Abbrechen</button></div></form>` : null}
      ${(accounts || []).map((a) => html`<div key=${a.id} style=${{ borderTop: '1px solid var(--border-soft)' }}><div class="conn"><div class="ic"><${Icon} n="scan" /></div><div><div style=${{ fontWeight: 600 }}>${a.displayName}</div><div class="muted num" style=${{ fontSize: 12 }}>${a.username}${a.hasSshPublicKey ? ' · SSH-Schlüssel' : ''}</div></div>
        <span style=${{ display: 'flex', gap: 6 }}><button class="btn sm" onClick=${() => showEvents(a)}>Verlauf</button><button class="btn sm danger" onClick=${() => revoke(a)} onBlur=${() => setArmed(null)}>${armed === a.id ? 'Wirklich sperren?' : 'Sperren'}</button></span></div>
        ${events[a.id] ? html`<div style=${{ padding: '0 12px 10px 52px', fontSize: 12 }}>${events[a.id].length ? events[a.id].map((ev) => html`<div key=${ev.id} class="muted">${new Date(ev.createdAt).toLocaleString('de-DE')} · ${ev.filename} · ${ev.status === 'processed' ? html`<a href=${BASE + 'doc/' + ev.documentId}>importiert</a>` : errorText(ev.reasonKey, 'abgelehnt')}</div>`) : html`<span class="muted">Noch keine Dateien empfangen.</span>`}</div>` : null}</div>`)}
      ${accounts && !accounts.length && !form ? html`<p class="muted" style=${{ padding: '0 12px 12px' }}>Noch kein Zugang. Jeder Scanner bekommt einen eigenen.</p>` : null}
    </section>`}
  </${Fragment}>`;
}

/* Which remote folders a source connector imports from (S3 prefixes, SFTP directories). */
const SCOPE_PLUGINS = ['amazon_s3', 'sftp_fetch'];
function SourceNode({ inst, node, scope, setScope, depth }) {
  const [open, setOpen] = useState(false);
  const [kids, setKids] = useState(null);
  const covered = scope.mode === 'all' || scope.paths.some((p) => node.path === p || node.path.startsWith(p.replace(/\/?$/, '/')));
  const inherited = covered && scope.mode !== 'all' && !scope.paths.includes(node.path);
  const toggle = () => {
    if (inherited) return;
    if (scope.mode === 'all') { setScope({ mode: 'selected', paths: [] }); return; }
    const on = scope.paths.includes(node.path);
    const prefix = node.path.replace(/\/?$/, '/');
    setScope({ mode: 'selected', paths: on ? scope.paths.filter((p) => p !== node.path) : [...scope.paths.filter((p) => !p.startsWith(prefix)), node.path] });
  };
  const expand = () => { setOpen(!open); if (!kids) api(`/connectors/installations/${inst.id}/source-nodes?parentPath=${encodeURIComponent(node.path)}`).then((r) => setKids(r.nodes)).catch(() => setKids([])); };
  return html`<div><div style=${{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 0', paddingLeft: depth * 16 }}>
      ${node.hasChildren ? html`<button class="icon-btn" style=${{ width: 22, height: 22 }} aria-label=${(open ? 'Zuklappen: ' : 'Aufklappen: ') + node.label} aria-expanded=${open} onClick=${expand}><${Icon} n=${open ? 'chevron-down' : 'chevron-right'} s=${14} /></button>` : html`<span style=${{ width: 22 }}></span>`}
      <label style=${{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}><input type="checkbox" checked=${covered} disabled=${inherited} onChange=${toggle} /><${Icon} n="folder" s=${14} />${node.label}</label>
      ${node.objectCount != null ? html`<span class="muted num" style=${{ fontSize: 12 }}>${node.objectCount}</span>` : null}</div>
    ${open ? (!kids ? html`<p class="muted" style=${{ paddingLeft: depth * 16 + 28, fontSize: 12 }}>Wird geladen …</p>` : kids.map((k) => html`<${SourceNode} key=${k.path} inst=${inst} node=${k} scope=${scope} setScope=${setScope} depth=${depth + 1} />`)) : null}</div>`;
}
function ConnectorSources({ inst, onClose, onSaved }) {
  const { A } = useApp();
  const [nodes, setNodes] = useState(null);
  const [scope, setScope] = useState(inst.sourceScope ?? { mode: 'all', paths: [] });
  const [busy, setBusy] = useState(false);
  useEffect(() => { api(`/connectors/installations/${inst.id}/source-nodes`).then((r) => setNodes(r.nodes)).catch((e) => setNodes({ error: errorText(e, t('connectors.sources.loadFailed')) })); }, []);
  const dirty = JSON.stringify(scope) !== JSON.stringify(inst.sourceScope ?? { mode: 'all', paths: [] });
  const save = async () => {
    setBusy(true);
    try { await api(`/connectors/installations/${inst.id}`, { method: 'PATCH', body: { sourceScope: scope } }); A.toast('Quellen gespeichert.'); onSaved(); } catch (e) { A.toast('Nicht gespeichert: ' + errorText(e, e.message)); }
    setBusy(false);
  };
  const root = inst.pluginId === 'amazon_s3' ? t('connectors.sources.rootBucket', { name: inst.displayName }) : t('connectors.sources.rootServer');
  return html`<div class="drawer" role="dialog" aria-label=${'Quellen: ' + inst.displayName}><div class="dh"><${Icon} n="folder-tree" />Quellen · ${inst.displayName}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${onClose}><${Icon} n="x" /></button></div>
    <div class="db">
      <label style=${{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}><input type="checkbox" checked=${scope.mode === 'all'} onChange=${(e) => setScope(e.target.checked ? { mode: 'all', paths: [] } : { mode: 'selected', paths: [] })} />${root}</label>
      <p class="muted" style=${{ fontSize: 12 }}>${scope.mode === 'all' ? t('connectors.sources.summaryAll') : t('connectors.sources.summarySelected', { count: scope.paths.length })} ${t('connectors.sources.subfoldersHint')}</p>
      ${!nodes ? html`<p class="muted">${t('connectors.sources.loading')}</p>` : nodes.error ? html`<p class="signin-error" role="alert">${nodes.error}</p>` : !nodes.length ? html`<p class="muted">Keine Ordner gefunden.</p>`
      : nodes.map((n) => html`<${SourceNode} key=${n.path} inst=${inst} node=${n} scope=${scope} setScope=${setScope} depth=${0} />`)}
      <div style=${{ marginTop: 12 }}><button class="btn primary" disabled=${busy || !dirty || (scope.mode === 'selected' && !scope.paths.length)} onClick=${save}>${busy ? 'Wird gespeichert …' : 'Speichern'}</button></div>
    </div></div>`;
}

/* Paperless-ngx: processing options, preview and import runs. */
const PL = (k, v) => t('connectors.plugins.paperless.' + k, v);
function PaperlessImport({ inst, onClose }) {
  const { A } = useApp();
  const [cfg, setCfg] = useState(null);
  const [preview, setPreview] = useState(null);
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const base = `/connectors/installations/${inst.id}/paperless`;
  const loadRun = () => api(`${base}/import-runs/latest`).then(setRun).catch(() => setRun(null));
  useEffect(() => { api(base).then(setCfg).catch((e) => setCfg({ error: e.message })); loadRun(); }, []);
  const active = run?.run && (run.run.status === 'pending' || run.run.status === 'running');
  useEffect(() => { if (!active) return undefined; const h = setInterval(loadRun, 3000); return () => clearInterval(h); }, [active]);
  const act = async (key, fn) => { setBusy(key); setMsg(null); try { await fn(); } catch (e) { setMsg(errorText(e, e.message)); } setBusy(''); };
  const setOpt = (patch) => act('save', async () => { const next = { ...cfg, ...patch }; await api(base, { method: 'PUT', body: { keepOcrText: next.keepOcrText, rerunOcr: next.rerunOcr, includeArchivedPdf: next.includeArchivedPdf } }); setCfg(next); });
  const test = () => act('test', async () => { const r = await api(`${base}/test-connection`, { method: 'POST', body: { credentials: {} } }); A.toast(PL('testSuccess', { version: r.apiVersion })); });
  const dry = () => act('dry', async () => { const r = await api(`${base}/dry-run`, { method: 'POST', body: {} }); setPreview(r.summary); });
  const start = () => act('import', async () => { const r = await api(`${base}/import`, { method: 'POST', body: {} }); setRun({ run: r.run, errors: [] }); A.toast(PL('importStarted')); });
  const retry = () => act('retry', async () => { const r = await api(`${base}/import-runs/retry-failed`, { method: 'POST', body: {} }); setRun({ run: r.run, errors: [] }); A.toast(PL('retryFailedStarted')); });
  const r = run?.run;
  const status = r ? PL('runStatus.' + r.status) : '';
  const progress = !r ? null : r.status === 'failed' ? (r.fatalErrorKey ? errorText(r.fatalErrorKey, PL('runFailedGeneric')) : PL('runFailedGeneric'))
    : r.status === 'completed' && run.errors?.length ? PL('runCompletedWithErrors', { processed: r.progressProcessed })
    : r.progressTotal != null ? PL('runProgress', { status, processed: r.progressProcessed, total: r.progressTotal }) : PL('runProgressNoTotal', { status, processed: r.progressProcessed });
  const count = (k, n) => PL(k + (PL(k + '_one') ? (n === 1 ? '_one' : '_other') : ''), { count: n });
  return html`<div class="drawer" role="dialog" aria-label=${PL('setupTitle')}><div class="dh"><${Icon} n="archive" />${inst.displayName}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${onClose}><${Icon} n="x" /></button></div>
    <div class="db">
      <p class="muted" style=${{ marginTop: 0 }}>${PL('setupLead')}</p>
      ${!cfg ? html`<p class="muted">Wird geladen …</p>` : cfg.error ? html`<p class="signin-error" role="alert">${errorText(cfg.error, cfg.error)}</p>` : html`
      <div class="section-t" style=${{ marginTop: 0 }}>${PL('connectionTitle')}</div>
      <div class="srow"><div><div class="n num">${cfg.baseUrl}</div><div class="d">${cfg.hasStoredApiToken ? 'API-Token' : cfg.hasStoredUsername ? 'Benutzername und Passwort' : ''} · ${PL('storedSecret')}</div></div><button class="btn sm" disabled=${!!busy} onClick=${test}>${busy === 'test' ? PL('testing') : PL('testConnection')}</button></div>
      <div class="section-t">${PL('pipelineTitle')}</div>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 8 }}><input type="checkbox" checked=${cfg.keepOcrText} disabled=${!!busy || active} onChange=${(e) => setOpt({ keepOcrText: e.target.checked, rerunOcr: e.target.checked ? false : cfg.rerunOcr })} />${PL('keepOcr')}</label>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 8 }}><input type="checkbox" checked=${cfg.rerunOcr} disabled=${!!busy || active} onChange=${(e) => setOpt({ rerunOcr: e.target.checked, keepOcrText: e.target.checked ? false : cfg.keepOcrText })} />${PL('rerunOcr')}</label>
      <label class="srow" style=${{ justifyContent: 'flex-start', gap: 8 }}><input type="checkbox" checked=${cfg.includeArchivedPdf} disabled=${!!busy || active} onChange=${(e) => setOpt({ includeArchivedPdf: e.target.checked })} />${PL('includeArchived')}</label>
      <div class="section-t">${PL('importTitle')}</div>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button class="btn" disabled=${!!busy || active} onClick=${dry}>${busy === 'dry' ? PL('dryRunBusy') : PL('dryRun')}</button><button class="btn primary" disabled=${!!busy || active} onClick=${start}>${busy === 'import' ? PL('importBusy') : PL('startImport')}</button>
        ${r && !active && run.errors?.length ? html`<button class="btn" disabled=${!!busy} onClick=${retry}>${busy === 'retry' ? PL('retryFailedBusy') : PL('retryFailedImport')}</button>` : null}</div>
      ${preview ? html`<div class="reason" style=${{ marginTop: 10 }}><${Icon} n="list-checks" /><span>${[count('countDocuments', preview.documentCount), PL('countTags', { count: preview.tagCount }), PL('countCorrespondents', { count: preview.correspondentCount }), PL('countTypes', { count: preview.documentTypeCount }), PL('countPaths', { count: preview.storagePathCount }), count('countFields', preview.customFieldCount)].join(' · ')}${preview.mappingConflicts.length ? html`<br />${PL('conflicts', { count: preview.mappingConflicts.length })}: ${preview.mappingConflicts.join(', ')}` : null}</span></div>` : null}
      ${msg ? html`<p class="signin-error" role="alert">${msg}</p>` : null}
      ${r ? html`<div class="section-t">${PL('runTitle')}</div>
        <p style=${{ margin: '0 0 6px' }}>${progress}</p>
        ${r.progressTotal ? html`<div class="bar" aria-hidden="true" style=${{ display: 'block' }}><i style=${{ background: 'var(--accent)', width: Math.min(100, Math.round((r.progressProcessed / r.progressTotal) * 100)) + '%' }}></i></div>` : null}
        <p class="muted" style=${{ fontSize: 12 }}>${r.startedAt ? 'Gestartet ' + new Date(r.startedAt).toLocaleString('de-DE') : 'Wartet auf den Start'}${r.completedAt ? ' · beendet ' + new Date(r.completedAt).toLocaleString('de-DE') : ''}</p>
        ${(run.errors || []).slice(0, 50).map((x) => html`<div key=${x.id} class="muted" style=${{ fontSize: 12 }}>${PL('importErrorRow', { title: x.sourceDocumentTitle || PL('importErrorUntitled', { sourceDocumentId: x.sourceDocumentId }), message: t(x.messageKey, x.messageParams) ?? x.messageDetail ?? x.messageKey, sourceDocumentId: x.sourceDocumentId })}</div>`)}` : null}`}
    </div></div>`;
}

function Connectors() {
  const { A } = useApp();
  const [data, setData] = useState(null);
  const [setup, setSetup] = useState(null);
  const [edit, setEdit] = useState(null);
  const [armed, setArmed] = useState(null);
  const [sources, setSources] = useState(null);
  const [paperless, setPaperless] = useState(null);
  const load = () => Promise.all([api('/connectors/catalog'), api('/connectors/installations')]).then(([c, i]) => setData({ plugins: c.plugins, admin: !!c.viewerIsServerAdmin, installs: i.installations ?? [] })).catch((e) => setData({ error: e.message }));
  useEffect(() => { load(); const q = new URLSearchParams(location.search); if (q.get('oauth') === 'success') A.toast('Konto verbunden.'); else if (q.get('oauth') === 'error') A.toast('Verbindung abgebrochen.'); }, []);
  const plugin = (id) => data?.plugins?.find((p) => p.id === id);
  async function rename(c, name) { try { await api(`/connectors/installations/${c.id}`, { method: 'PATCH', body: { displayName: name } }); load(); } catch (e) { A.toast('Nicht gespeichert: ' + e.message); } }
  async function remove(c) {
    if (armed !== c.id) { setArmed(c.id); return; }
    setArmed(null);
    try { await api(`/connectors/installations/${c.id}`, { method: 'DELETE' }); A.toast(`„${c.displayName}“ getrennt. Importierte Dokumente bleiben.`); setEdit(null); load(); } catch (e) { A.toast('Nicht getrennt: ' + e.message); }
  }
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Konnektoren' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Konnektoren</h1><p>Woher Dokumente kommen und wohin veröffentlichte Daten gehen.</p></div></div>
    ${!data ? html`<p class="muted">Wird geladen …</p>` : data.error ? html`<div class="reason"><${Icon} n="triangle-alert" c="var(--err)" /><span>Konnektoren konnten nicht geladen werden: ${data.error}</span></div>` : html`
    <div class="section-t" style=${{ marginTop: 0 }}>Meine Verbindungen</div>
    ${data.installs.length ? html`<section class="panel" style=${{ marginBottom: 18 }}>${data.installs.map((c) => html`<div key=${c.id} class="conn"><div class="ic"><${Icon} n=${PLUGIN_ICON[c.pluginId] ?? 'plug'} /></div><div style=${{ flex: 1 }}>
        ${edit === c.id ? html`<input class="input" autoFocus aria-label="Name" defaultValue=${c.displayName} onBlur=${(e) => { if (e.target.value.trim() && e.target.value !== c.displayName) rename(c, e.target.value.trim()); setEdit(null); }} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} />` : html`<div style=${{ fontWeight: 600 }}>${c.displayName}</div>`}
        <div class="muted" style=${{ fontSize: 12 }}>${plugin(c.pluginId) ? pluginName(plugin(c.pluginId)) : c.pluginId}${c.enabled === false ? ' · pausiert' : ''} · seit ${fmtDate(c.createdAt.slice(0, 10))}${c.sync?.lastRunAt ? ' · zuletzt abgerufen ' + fmtDate(c.sync.lastRunAt.slice(0, 10)) : ''}</div>${c.sync?.lastErrorKey ? html`<div class="signin-error" role="status" style=${{ fontSize: 12, marginTop: 2 }}>${t(c.sync.lastErrorKey) || c.sync.lastErrorKey}</div>` : null}</div>
        <span style=${{ display: 'flex', gap: 6 }}>${SCOPE_PLUGINS.includes(c.pluginId) ? html`<button class="btn sm" onClick=${() => setSources(c)}>Quellen</button>` : null}${c.pluginId === 'paperless' ? html`<button class="btn sm" onClick=${() => setPaperless(c)}>Import</button>` : null}<button class="btn sm" onClick=${() => setEdit(c.id)}>Umbenennen</button><button class="btn sm danger" onClick=${() => remove(c)} onBlur=${() => setArmed(null)}>${armed === c.id ? 'Wirklich trennen?' : 'Trennen'}</button></span></div>`)}</section>`
      : html`<p class="muted" style=${{ marginBottom: 18 }}>Noch keine Verbindung eingerichtet.</p>`}
    <${SftpInbox} />
    <div class="section-t">Verfügbar</div>
    <div class="cat">${data.plugins.map((k) => html`<div key=${k.id} class="item"><div style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><${Icon} n=${PLUGIN_ICON[k.id] ?? 'plug'} /><b>${pluginName(k)}</b><span class="muted" style=${{ marginLeft: 'auto', fontSize: 12 }}>${(k.capabilities || []).map((x) => (x === 'source' ? 'Import' : 'Export')).join(' · ')}</span></div>
      <div class="t2" style=${{ fontSize: 12.5 }}>${t(k.descriptionKey)}</div><button class="btn sm" style=${{ justifySelf: 'start' }} onClick=${() => (k.id === 'gmail' ? Promise.all([api('/connectors/plugins/imap'), api('/connectors/plugins/gmail')]).then(([imap, gmail]) => ({ ...imap, preset: GMAIL_PRESET, oauthAlternative: gmail })) : api('/connectors/plugins/' + k.id)).then((p) => setSetup(p)).catch((e) => A.toast(e.message))}>${data.installs.some((c) => c.pluginId === k.id) && ['gmail', 'outlook', 'imap'].includes(k.id) ? 'Weiteres Konto verbinden' : 'Einrichten'}</button></div>`)}</div>`}
  </div></div>
  ${setup && html`<${ConnectorSetup} key=${setup.id + (setup.preset ? ':preset' : '')} plugin=${setup} admin=${data?.admin} onClose=${() => setSetup(null)} onDone=${() => { setSetup(null); load(); }} />`}
  ${sources && html`<${ConnectorSources} inst=${sources} onClose=${() => setSources(null)} onSaved=${() => { setSources(null); load(); }} />`}
  ${paperless && html`<${PaperlessImport} inst=${paperless} onClose=${() => setPaperless(null)} />`}</${Fragment}>`;
}

/* ---------- settings ---------- */
function AccountSecurity() {
  const { S, A } = useApp();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [keys, setKeys] = useState(null);
  const [tf, setTf] = useState({ step: 'idle', password: '', uri: '', qr: '', backup: [], code: '' });
  const [twoFactorOn, setTwoFactorOn] = useState(!!S.user?.twoFactorEnabled);
  const loadKeys = () => authClient.passkey.listUserPasskeys().then(({ data }) => setKeys(data ?? [])).catch(() => setKeys([]));
  useEffect(() => { loadKeys(); }, []);
  const changePassword = async (e) => {
    e.preventDefault();
    const { error } = await authClient.changePassword({ currentPassword: pw.current, newPassword: pw.next, revokeOtherSessions: true });
    if (error) { A.toast(error.status === 400 || error.status === 401 ? 'Aktuelles Passwort stimmt nicht oder das neue erfüllt die Richtlinie nicht.' : 'Passwort nicht geändert.'); return; }
    setPw({ current: '', next: '' }); A.toast('Passwort geändert. Andere Sitzungen sind abgemeldet.');
  };
  const addKey = async () => { const { error } = await authClient.passkey.addPasskey({ name: navigator.platform || 'Passkey' }); if (error) A.toast('Passkey nicht angelegt.'); else { A.toast('Passkey angelegt.'); loadKeys(); } };
  const [armed, setArmed] = useState(null);
  const delKey = async (k) => { if (armed !== k.id) { setArmed(k.id); return; } setArmed(null); const { error } = await authClient.passkey.deletePasskey({ id: k.id }); if (error) A.toast('Passkey nicht entfernt.'); else loadKeys(); };
  const startTf = async (e) => {
    e.preventDefault();
    const { data, error } = await authClient.twoFactor.enable({ password: tf.password });
    if (error || !data) { A.toast('Passwort stimmt nicht.'); return; }
    const { default: QRCode } = await import('qrcode');
    setTf({ ...tf, step: 'verify', uri: data.totpURI, qr: await QRCode.toDataURL(data.totpURI, { margin: 1, width: 180 }), backup: data.backupCodes ?? [], password: '' });
  };
  const verifyTf = async (e) => {
    e.preventDefault();
    const { error } = await authClient.twoFactor.verifyTotp({ code: tf.code.trim() });
    if (error) { A.toast('Der Code stimmt nicht.'); return; }
    setTwoFactorOn(true); setTf({ ...tf, step: 'done', code: '' }); A.toast('Zwei-Faktor-Anmeldung ist aktiv.');
  };
  const disableTf = async (e) => {
    e.preventDefault();
    const { error } = await authClient.twoFactor.disable({ password: tf.password });
    if (error) { A.toast('Passwort stimmt nicht.'); return; }
    setTwoFactorOn(false); setTf({ step: 'idle', password: '', uri: '', qr: '', backup: [], code: '' }); A.toast('Zwei-Faktor-Anmeldung ist aus.');
  };
  return html`<${Fragment}>
    <div class="section-t">Passwort</div>
    <form class="srow" onSubmit=${changePassword}><div><div class="n">Passwort ändern</div><div class="d">Danach sind Ihre anderen Sitzungen abgemeldet.</div></div>
      <div style=${{ display: 'grid', gap: 6, minWidth: 260 }}><input class="input" type="password" autocomplete="current-password" placeholder="Aktuelles Passwort" aria-label="Aktuelles Passwort" required value=${pw.current} onInput=${(e) => setPw({ ...pw, current: e.target.value })} /><input class="input" type="password" autocomplete="new-password" placeholder="Neues Passwort" aria-label="Neues Passwort" required value=${pw.next} onInput=${(e) => setPw({ ...pw, next: e.target.value })} /><button class="btn sm">Ändern</button></div></form>
    <div class="section-t">Passkeys</div>
    <div class="srow"><div><div class="n">Anmelden ohne Passwort</div><div class="d">${keys === null ? 'Wird geladen …' : keys.length ? keys.length + ' Passkey' + (keys.length === 1 ? '' : 's') : 'Noch kein Passkey.'}</div></div><button class="btn sm" onClick=${addKey}><${Icon} n="fingerprint" s=${14} />Passkey hinzufügen</button></div>
    ${(keys || []).map((k) => html`<div key=${k.id} class="srow"><div><div class="n">${k.name || 'Passkey'}</div><div class="d">angelegt ${fmtDate(String(k.createdAt).slice(0, 10))}</div></div><button class="btn sm danger" onClick=${() => delKey(k)} onBlur=${() => setArmed(null)}>${armed === k.id ? 'Wirklich entfernen?' : 'Entfernen'}</button></div>`)}
    <div class="section-t">Zwei-Faktor-Anmeldung</div>
    ${twoFactorOn && tf.step !== 'done' ? html`<form class="srow" onSubmit=${disableTf}><div><div class="n">Aktiv</div><div class="d">Zum Ausschalten Passwort bestätigen.</div></div><div style=${{ display: 'flex', gap: 6 }}><input class="input" type="password" autocomplete="current-password" placeholder="Passwort" aria-label="Passwort" required value=${tf.password} onInput=${(e) => setTf({ ...tf, password: e.target.value })} /><button class="btn sm danger">Ausschalten</button></div></form>`
    : tf.step === 'verify' ? html`<form class="srow" onSubmit=${verifyTf} style=${{ alignItems: 'start' }}><div><div class="n">App einrichten</div><div class="d">QR-Code mit einer Authenticator-App scannen, dann den angezeigten Code eingeben. Bewahren Sie die Wiederherstellungscodes sicher auf.</div>
        <img src=${tf.qr} alt="QR-Code für die Authenticator-App" width="180" height="180" style=${{ marginTop: 8, background: '#fff', borderRadius: 6 }} />
        <div class="crop num" style=${{ marginTop: 8, display: 'grid', gridTemplateColumns: 'repeat(2, auto)', gap: '2px 16px' }}>${tf.backup.map((c) => html`<span key=${c}>${c}</span>`)}</div></div>
        <div style=${{ display: 'flex', gap: 6 }}><input class="input" inputmode="numeric" autocomplete="one-time-code" placeholder="Code" aria-label="Code aus der App" required value=${tf.code} onInput=${(e) => setTf({ ...tf, code: e.target.value })} /><button class="btn sm primary">Aktivieren</button></div></form>`
    : tf.step === 'done' ? html`<div class="srow"><div><div class="n">Aktiv</div><div class="d">Ab der nächsten Anmeldung wird ein Code abgefragt.</div></div></div>`
    : html`<form class="srow" onSubmit=${startTf}><div><div class="n">Aus</div><div class="d">Mit Passwort bestätigen, dann eine Authenticator-App verbinden.</div></div><div style=${{ display: 'flex', gap: 6 }}><input class="input" type="password" autocomplete="current-password" placeholder="Passwort" aria-label="Passwort" required value=${tf.password} onInput=${(e) => setTf({ ...tf, password: e.target.value })} /><button class="btn sm">Einrichten</button></div></form>`}
  </${Fragment}>`;
}

/* Fristen: dated values with a date role across all schemas, as month calendar and list. */
const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const daysUntil = (iso) => Math.round((Date.parse(iso + 'T00:00:00') - Date.parse(isoOf(new Date()) + 'T00:00:00')) / 86400000);
const dueLabel = (n) => (n === 0 ? 'heute' : n === 1 ? 'morgen' : n === -1 ? 'gestern' : n < 0 ? `vor ${-n} Tagen` : `in ${n} Tagen`);
const amountText = (a) => (a ? (a.currency ? fmtMoney(a.value, a.currency) : fmtNum(a.value, 2)) + (a.role === 'receivable' ? ' erwartet' : '') : '');

function DeadlineItem({ d, compact }) {
  const n = daysUntil(d.date);
  return html`<a class=${'dl-item' + (compact ? ' compact' : '') + (d.confirmed ? '' : ' open')} href=${BASE + 'doc/' + d.documentId} title=${`${SCHEMA_FIELD_ROLE_LABELS[d.role]} · ${d.documentTitle}${d.confirmed ? '' : ' · noch nicht bestätigt'}`}>
    <span class=${'dl-dot r-' + d.role}></span>
    <span class="dl-main"><b>${SCHEMA_FIELD_ROLE_LABELS[d.role]}</b> ${d.documentTitle}${compact ? null : html`<span class="muted"> · ${d.schemaName}</span>`}</span>
    ${compact ? null : html`<span class="num dl-amt">${amountText(d.amount)}</span>`}
    ${d.confirmed || compact ? null : html`<span class="badge b-warn" title="Von Docuvate erkannt, noch nicht bestätigt">unsicher</span>`}
    ${compact ? null : html`<span class=${'muted num dl-when' + (n < 0 ? ' past' : n <= 14 ? ' soon' : '')}>${fmtDate(d.date)} · ${dueLabel(n)}</span>`}
  </a>`;
}

/* E-mail reminders: one daily digest when a deadline's lead time starts (see DEADLINE_REMIND_DAYS). */
function ReminderToggle() {
  const { A } = useApp();
  const [st, setSt] = useState(null);
  useEffect(() => { api('/deadline-reminders').then(setSt).catch(() => setSt(null)); }, []);
  if (!st) return null;
  const lead = Object.entries(DEADLINE_REMIND_DAYS).filter(([r]) => r !== 'deadline' && r !== 'appointment').map(([r, d]) => `${SCHEMA_FIELD_ROLE_LABELS[r]} ${d} Tage`).join(', ');
  const title = st.mailConfigured ? `Eine Mail an ${st.email ?? 'dich'}, sobald eine Frist näher rückt (${lead} vorher).` : 'Diese Instanz kann keine E-Mails senden.';
  const set = async (v) => { try { const next = await api('/deadline-reminders', { method: 'PUT', body: { enabled: v } }); setSt(next); A.toast(next.enabled ? `Erinnerungen gehen an ${next.email}.` : 'Erinnerungen ausgeschaltet.'); } catch (e) { A.toast(e.message); } };
  return html`<span title=${title} style=${{ display: 'inline-flex', alignItems: 'center', gap: 8, opacity: st.mailConfigured ? 1 : 0.6 }}><${Toggle} on=${st.enabled} set=${st.mailConfigured ? set : () => {}} label="Erinnerung per E-Mail" /><span>Erinnerung per E-Mail</span></span>`;
}

function CalendarFeedDialog({ onClose }) {
  const { A } = useApp();
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/calendar-feed').then(setSt).catch((e) => setSt({ error: e.message })); }, []);
  const create = async () => { setBusy(true); try { setSt(await api('/calendar-feed', { method: 'POST' })); } catch (e) { A.toast(e.message); } finally { setBusy(false); } };
  const revoke = async () => { setBusy(true); try { await api('/calendar-feed', { method: 'DELETE' }); setSt({ url: null, createdAt: null, lastFetchedAt: null }); A.toast('Kalender-Link widerrufen.'); } catch (e) { A.toast(e.message); } finally { setBusy(false); } };
  const copy = async () => { try { await navigator.clipboard.writeText(st.url); A.toast('Link kopiert.'); } catch { A.toast('Kopieren nicht möglich. Bitte den Link markieren und kopieren.'); } };
  const fmtTs = (t) => new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}><div class="palette" role="dialog" aria-modal="true" aria-label="Fristen im Kalender abonnieren" style=${{ padding: 18, maxWidth: 560 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><${Icon} n="calendar-plus" /><b style=${{ fontSize: 15 }}>Im eigenen Kalender abonnieren</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${onClose}><${Icon} n="x" /></button></div>
    <p class="muted" style=${{ marginTop: 0 }}>Deine Fristen erscheinen in Google Kalender, Outlook oder Apple Kalender und aktualisieren sich von selbst, wenn du Werte bestätigst oder korrigierst.</p>
    ${!st ? html`<p class="muted">Wird geladen …</p>` : st.error ? html`<p class="err">${st.error}</p>` : st.url ? html`
      <div class="form-row" style=${{ gridTemplateColumns: '1fr' }}><input class="input num" readonly value=${st.url} onFocus=${(e) => e.target.select()} aria-label="Kalender-Link" /></div>
      <div style=${{ display: 'flex', gap: 8, margin: '8px 0 12px' }}><button class="btn primary" onClick=${copy}><${Icon} n="copy" s=${14} />Link kopieren</button><a class="btn" href=${st.url.replace(/^https?:/, 'webcal:')}><${Icon} n="calendar" s=${14} />In Kalender-App öffnen</a></div>
      <p class="muted" style=${{ fontSize: 12 }}>Der Link wird nur jetzt angezeigt. Wer ihn hat, sieht deine Fristen (Titel, Daten, Beträge, keine Dateien). Einfügen: Google Kalender → „Weitere Kalender“ → „Per URL“; Outlook → „Kalender hinzufügen“ → „Aus dem Internet“; Apple → „Ablage“ → „Neues Kalenderabonnement“.</p>`
    : st.createdAt ? html`
      <p>Ein Kalender-Link ist aktiv seit ${fmtTs(st.createdAt)}. ${st.lastFetchedAt ? `Zuletzt abgerufen ${fmtTs(st.lastFetchedAt)}.` : 'Noch nie abgerufen.'}</p>
      <p class="muted" style=${{ fontSize: 12 }}>Den Link selbst zeigen wir aus Sicherheitsgründen nur beim Erstellen. Ein neuer Link macht den alten ungültig.</p>
      <div style=${{ display: 'flex', gap: 8 }}><button class="btn" disabled=${busy} onClick=${create}><${Icon} n="refresh-cw" s=${14} />Neuen Link erzeugen</button><button class="btn danger" disabled=${busy} onClick=${revoke}><${Icon} n="link-2-off" s=${14} />Widerrufen</button></div>`
    : html`<button class="btn primary" disabled=${busy} onClick=${create}><${Icon} n="link" s=${14} />Privaten Kalender-Link erzeugen</button>`}
  </div></div>`;
}

function Deadlines() {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [data, setData] = useState(null);
  const [upcoming, setUpcoming] = useState(null);
  const [unreadable, setUnreadable] = useState([]);
  const [allLater, setAllLater] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const { S } = useApp();
  const first = month; const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const gridStart = new Date(first); gridStart.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const gridEnd = new Date(last); gridEnd.setDate(last.getDate() + (6 - ((last.getDay() + 6) % 7)));
  useEffect(() => { setData(null); api(`/deadlines?from=${isoOf(gridStart)}&to=${isoOf(gridEnd)}`).then(setData).catch((e) => setData({ error: e.message, items: [] })); }, [month.getTime()]);
  useEffect(() => { const t = new Date(); const to = new Date(t); to.setDate(t.getDate() + 1080); const from = new Date(t); from.setDate(t.getDate() - 14); api(`/deadlines?from=${isoOf(from)}&to=${isoOf(to)}`).then((r) => { setUpcoming(r.items); setUnreadable(r.unreadable ?? []); }).catch(() => setUpcoming([])); }, []);
  const byDay = {}; for (const d of data?.items ?? []) (byDay[d.date] ||= []).push(d);
  const days = []; for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  const today = isoOf(new Date());
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const overdue = (upcoming ?? []).filter((d) => d.date < today);
  const horizon = new Date(); horizon.setDate(horizon.getDate() + 90);
  const next = (upcoming ?? []).filter((d) => d.date >= today && d.date <= isoOf(horizon));
  const later = (upcoming ?? []).filter((d) => d.date > isoOf(horizon));
  // Schemas made before roles existed: their dates cannot appear here until a role is set.
  const noRole = S.schemas.filter((x) => x.active && x.docs && x.fields.some((y) => y.apiType === 'date') && !x.fields.some((y) => y.apiType === 'date' && y.role));
  const empty = upcoming && upcoming.length === 0 && !unreadable.length && data && !data.error && data.items.length === 0;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Fristen' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Fristen</h1><p>Fälligkeiten, Kündigungsfristen und Termine aus allen Dokumenten. Welche Felder hier erscheinen, legt ihre Rolle im Schema fest.</p></div>
      <div class="act"><${ReminderToggle} /><button class="btn" onClick=${() => setFeedOpen(true)}><${Icon} n="calendar-plus" />Im Kalender abonnieren</button></div></div>
    ${noRole.map((x) => html`<div key=${x.id} class="reason" style=${{ marginBottom: 10 }}><${Icon} n="info" /><span>Die Datumsfelder im Schema „${x.name}“ haben noch keine Rolle, deshalb fehlen sie hier. <a href=${BASE + 'schema/' + x.id}>Rolle festlegen</a></span></div>`)}
    ${unreadable.map((d) => html`<div key=${d.documentId + d.fieldKey} class="reason" style=${{ marginBottom: 10 }}><${Icon} n="triangle-alert" c="var(--warn)" /><span>${d.fieldLabel} in „${d.documentTitle}“ ist kein eindeutiges Datum: „${d.text}“. <a href=${BASE + 'doc/' + d.documentId + '/' + d.fieldKey}>Wert korrigieren</a></span></div>`)}
    ${empty ? html`<div class="empty"><div class="ico"><${Icon} n="calendar-clock" s=${22} /></div><h3>Noch keine Fristen</h3><p>Fristen entstehen aus Datumsfeldern mit einer Rolle wie „Fällig am“ oder „Kündbar bis“. Die Vorlagen für Rechnungen, Verträge, Versicherungen und Abos bringen sie mit.</p><a class="btn primary" href=${BASE + 'marketplace'}>Zum Marktplatz</a></div>` : html`
    <div class="dl-wrap">
      <section class="card dl-cal" aria-label="Monatskalender">
        <div class="dl-head"><button class="icon-btn" aria-label="Voriger Monat" onClick=${() => shift(-1)}><${Icon} n="chevron-left" /></button><b>${MONTHS[month.getMonth()]} ${month.getFullYear()}</b><button class="icon-btn" aria-label="Nächster Monat" onClick=${() => shift(1)}><${Icon} n="chevron-right" /></button><button class="btn sm ghost" style=${{ marginLeft: 'auto' }} onClick=${() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Heute</button></div>
        ${data?.error ? html`<p class="err">${data.error}</p>` : null}
        <div class="dl-grid" role="grid">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => html`<div key=${w} class="dl-wd" role="columnheader">${w}</div>`)}
          ${days.map((d) => { const iso = isoOf(d); const items = byDay[iso] || []; return html`<div key=${iso} role="gridcell" class=${'dl-day' + (d.getMonth() !== month.getMonth() ? ' out' : '') + (iso === today ? ' today' : '')}><span class="dl-n num">${d.getDate()}</span>${items.slice(0, 3).map((x) => html`<${DeadlineItem} key=${x.documentId + x.fieldKey} d=${x} compact />`)}${items.length > 3 ? html`<span class="muted" style=${{ fontSize: 11 }}>+${items.length - 3} weitere</span>` : null}</div>`; })}
        </div>
      </section>
      <section class="card dl-list" aria-label="Nächste Fristen">
        ${overdue.length ? html`<h3>Überfällig (14 Tage)</h3>${overdue.map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`)}` : null}
        <h3>Nächste 90 Tage</h3>
        ${!upcoming ? html`<p class="muted">Wird geladen …</p>` : next.length ? next.map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`) : html`<p class="muted">Keine Fristen in den nächsten 90 Tagen.</p>`}
        ${later.length ? html`<h3>Später</h3>${(allLater ? later : later.slice(0, 8)).map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`)}${later.length > 8 && !allLater ? html`<button class="btn sm ghost" onClick=${() => setAllLater(true)}>Alle ${later.length} zeigen</button>` : null}` : null}
      </section>
    </div>`}
  </div></div>
  ${feedOpen && html`<${CalendarFeedDialog} onClose=${() => setFeedOpen(false)} />`}
  </${Fragment}>`;
}

/* Audit log (Administration): who changed what, denied attempts and sign-ins. */
const AUDIT_ACTIONS = [
  [/^auth\.sign-in$/, 'Angemeldet'],
  [/^access-token\.create$/, 'API-Token erstellt'],
  [/^access-token\.revoke$/, 'API-Token widerrufen'],
  [/^POST \/v1\/admin\/users$/, 'Person eingeladen'],
  [/\/role$/, 'Rolle geändert'],
  [/\/ban$/, 'Konto gesperrt'],
  [/\/unban$/, 'Konto entsperrt'],
  [/\/revoke-sessions$/, 'Alle Sitzungen beendet'],
  [/\/resend-invitation$/, 'Einladung erneut gesendet'],
  [/\/revoke-invitation$/, 'Einladung zurückgezogen'],
  [/\/feature-flags$/, 'Funktionen geändert'],
  [/password-policy$/, 'Passwortregeln geändert'],
  [/oidc-providers/, 'Anmeldeanbieter geändert'],
  [/marketplace\/submissions/, 'Marktplatz-Einreichung geprüft'],
  [/connectors\/oauth\/apps/, 'Google- oder Microsoft-Zugang geändert'],
  [/\/ml\//, 'Modellverwaltung'],
];
const auditLabel = (a) => (AUDIT_ACTIONS.find(([re]) => re.test(a)) || [null, a])[1];
const AUDIT_OUTCOME = { success: ['b-ok', 'Erfolgreich'], denied: ['b-err', 'Abgelehnt'], failed: ['b-warn', 'Fehlgeschlagen'] };

function AuditLog({ users }) {
  const { A } = useApp();
  const [items, setItems] = useState(null);
  const [next, setNext] = useState(null);
  const names = Object.fromEntries((users || []).map((u) => [u.id, u.name || u.email]));
  const load = (before) => api('/admin/audit-events?limit=50' + (before ? '&before=' + encodeURIComponent(before) : ''))
    .then((r) => { setItems((prev) => (before ? [...(prev || []), ...r.items] : r.items)); setNext(r.nextBefore); })
    .catch((e) => { setItems((prev) => prev || []); A.toast(e.message); });
  useEffect(() => { load(null); }, []);
  if (!items) return html`<p class="muted">Wird geladen …</p>`;
  if (!items.length) return html`<div class="empty"><h3>Noch keine Einträge</h3><p>Änderungen der Administration, API-Token und Anmeldungen erscheinen hier.</p></div>`;
  return html`<p class="muted" style=${{ marginTop: 0 }}>Änderungen der Administration, abgelehnte Zugriffe, API-Token und Anmeldungen. Einträge lassen sich nicht ändern.</p>
    <table class="gal-fields"><thead><tr><th>Zeit</th><th>Wer</th><th>Was</th><th>Ergebnis</th><th>Adresse</th></tr></thead><tbody>
    ${items.map((e) => { const [cls, label] = AUDIT_OUTCOME[e.outcome] || ['b-neutral', e.outcome]; return html`<tr key=${e.id}>
      <td class="num" style=${{ whiteSpace: 'nowrap', paddingRight: 12 }}>${new Date(e.occurredAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' })}</td>
      <td style=${{ paddingRight: 12 }}>${e.actorId ? names[e.actorId] || e.actorId : '—'}${e.actorKind === 'token' ? html`<span class="muted"> · Token</span>` : null}</td>
      <td style=${{ paddingRight: 12 }} title=${e.action}>${auditLabel(e.action)}${e.targetId ? html`<span class="muted"> · ${names[e.targetId] || e.targetId}</span>` : null}</td>
      <td><span class=${'badge ' + cls}>${label}</span></td>
      <td class="muted num">${e.clientAddress || '—'}</td></tr>`; })}
    </tbody></table>
    ${next ? html`<div style=${{ marginTop: 12 }}><button class="btn" onClick=${() => load(next)}>Ältere laden</button></div>` : null}`;
}

function Members({ users, reload }) {
  const { S, A } = useApp();
  const [form, setForm] = useState(null);
  const [armed, setArmed] = useState(null);
  const act = async (fn, ok) => { try { await fn(); A.toast(ok); reload(); } catch (e) { A.toast(errorText(e, 'Nicht möglich: ' + e.message)); } };
  const confirmThen = (key, fn) => { if (armed !== key) { setArmed(key); return; } setArmed(null); fn(); };
  const invite = (e) => { e.preventDefault(); act(() => api('/admin/users', { method: 'POST', body: { email: form.email.trim(), name: form.name.trim(), role: form.role } }), `Einladung an ${form.email.trim()} gesendet.`).then(() => setForm(null)); };
  return html`<${Fragment}>
    <div class="srow"><div><div class="n">Mitglieder</div><div class="d">${(users?.length ?? 0)} Konten. Neue Personen kommen nur per Einladung dazu.</div></div><button class="btn sm" onClick=${() => setForm({ email: '', name: '', role: 'member' })}><${Icon} n="user-plus" s=${14} />Einladen</button></div>
    ${form ? html`<form class="srow" onSubmit=${invite}><div style=${{ display: 'grid', gap: 6, flex: 1 }}><input class="input" type="email" required placeholder="E-Mail" aria-label="E-Mail" value=${form.email} onInput=${(e) => setForm({ ...form, email: e.target.value })} /><input class="input" required placeholder="Name" aria-label="Name" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div style=${{ display: 'flex', gap: 6, alignItems: 'center' }}><select class="input" aria-label="Rolle" value=${form.role} onChange=${(e) => setForm({ ...form, role: e.target.value })}><option value="member">Mitglied</option><option value="admin">Administration</option></select><button class="btn sm primary">Einladung senden</button><button type="button" class="btn sm" onClick=${() => setForm(null)}>Abbrechen</button></div></form>` : null}
    ${(users || []).map((u) => { const me = u.id === S.user?.id; const invited = u.accountStatus === 'invited'; return html`<div key=${u.id} class="srow"><div><div class="n">${u.name}${me ? ' (Sie)' : ''}</div><div class="d">${u.email}${invited ? ' · eingeladen' : u.lastLoginAt ? ' · zuletzt ' + new Date(u.lastLoginAt).toLocaleDateString('de-DE') : ''}${u.banned ? ' · gesperrt' : ''}</div></div>
      <div style=${{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <select class="input" style=${{ width: 150 }} aria-label=${'Rolle von ' + u.name} disabled=${me} value=${u.role} onChange=${(e) => act(() => api(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role: e.target.value } }), 'Rolle geändert.')}><option value="member">Mitglied</option><option value="admin">Administration</option></select>
        ${invited ? html`<button class="btn sm" onClick=${() => act(() => api(`/admin/users/${u.id}/resend-invitation`, { method: 'POST' }), 'Einladung erneut gesendet.')}>Erneut senden</button><button class="btn sm danger" onBlur=${() => setArmed(null)} onClick=${() => confirmThen('rev' + u.id, () => act(() => api(`/admin/users/${u.id}/revoke-invitation`, { method: 'POST' }), 'Einladung zurückgezogen.'))}>${armed === 'rev' + u.id ? 'Wirklich zurückziehen?' : 'Zurückziehen'}</button>`
        : me ? null : u.banned ? html`<button class="btn sm" onClick=${() => act(() => api(`/admin/users/${u.id}/unban`, { method: 'POST' }), 'Konto entsperrt.')}>Entsperren</button>`
        : html`<button class="btn sm" onClick=${() => act(() => api(`/admin/users/${u.id}/revoke-sessions`, { method: 'POST' }), 'Alle Sitzungen beendet.')}>Abmelden</button><button class="btn sm danger" onBlur=${() => setArmed(null)} onClick=${() => confirmThen('ban' + u.id, () => act(() => api(`/admin/users/${u.id}/ban`, { method: 'POST', body: {} }), 'Konto gesperrt.'))}>${armed === 'ban' + u.id ? 'Wirklich sperren?' : 'Sperren'}</button>`}
      </div></div>`; })}
  </${Fragment}>`;
}

/* Personal access tokens for the REST API and the MCP endpoint (AI assistants). */
/* A settings section contributed by the optional extension script (see extensions.js). */
function ExtSection({ section }) {
  const { S, A } = useApp();
  const box = useRef(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const cleanup = section.mount(box.current, { api, toast: A.toast, user: S.user, errorText });
    return () => { if (typeof cleanup === 'function') cleanup(); };
  }, [section]);
  return html`<div ref=${box}></div>`;
}

function ApiAccess() {
  const { A } = useApp();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null);
  const [created, setCreated] = useState(null);
  const [armed, setArmed] = useState(null);
  const load = () => api('/access-tokens').then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  const mcpUrl = location.origin + '/api/v1/mcp';
  const copy = (v, what) => navigator.clipboard?.writeText(v).then(() => A.toast(what + ' kopiert.'));
  async function create(e) {
    e.preventDefault();
    try {
      const r = await api('/access-tokens', { method: 'POST', body: { name: form.name.trim(), scope: form.scope, ...(form.days ? { expiresInDays: Number(form.days) } : {}) } });
      setCreated(r); setForm(null); load();
    } catch (err) { A.toast(errorText(err, 'Nicht angelegt: ' + err.message)); }
  }
  async function revoke(tk) {
    if (armed !== tk.id) { setArmed(tk.id); return; }
    setArmed(null);
    try { await api('/access-tokens/' + tk.id, { method: 'DELETE' }); A.toast(`„${tk.name}“ widerrufen.`); load(); } catch (err) { A.toast('Nicht widerrufen: ' + err.message); }
  }
  const claudeCmd = (tok) => `claude mcp add --transport http docuvate ${mcpUrl} --header "Authorization: Bearer ${tok}"`;
  const jsonCfg = (tok) => JSON.stringify({ mcpServers: { docuvate: { type: 'http', url: mcpUrl, headers: { Authorization: 'Bearer ' + tok } } } }, null, 2);
  return html`<${Fragment}>
    <p class="muted" style=${{ marginTop: 0 }}>Mit einem Zugriffsschlüssel können KI-Assistenten (über MCP) und eigene Programme (über die REST-API) auf Ihre Dokumente und Daten zugreifen, mit Ihren Rechten. Lese-Schlüssel können nichts verändern.</p>
    <div class="field-copy"><label for="mcp-url">MCP-Adresse</label><div><input id="mcp-url" class="input num" readonly value=${mcpUrl} onFocus=${(e) => e.target.select()} /><button class="btn sm" onClick=${() => copy(mcpUrl, 'Adresse')}><${Icon} n="copy" s=${13} />Kopieren</button></div></div>
    ${created ? html`<div class="reason" style=${{ margin: '12px 0', alignItems: 'start' }}><${Icon} n="key-round" /><div style=${{ flex: 1, minWidth: 0 }}>
        <b>Schlüssel „${created.item.name}“</b> – nur jetzt sichtbar. Bewahren Sie ihn wie ein Passwort auf.
        <div style=${{ display: 'flex', gap: 6, margin: '6px 0' }}><input class="input num" readonly value=${created.token} aria-label="Zugriffsschlüssel" onFocus=${(e) => e.target.select()} /><button class="btn sm" onClick=${() => copy(created.token, 'Schlüssel')}>Kopieren</button></div>
        <div class="muted" style=${{ fontSize: 12 }}>Claude Code:</div>
        <pre class="code">${claudeCmd(created.token)}</pre>
        <div class="muted" style=${{ fontSize: 12 }}>Andere MCP-Clients (JSON):</div>
        <pre class="code">${jsonCfg(created.token)}</pre></div>
      <button class="icon-btn" aria-label="Schließen" onClick=${() => setCreated(null)}><${Icon} n="x" /></button></div>` : null}
    <div class="section-t" style=${{ display: 'flex', alignItems: 'center' }}>Zugriffsschlüssel${form ? null : html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => setForm({ name: '', scope: 'read', days: '90' })}><${Icon} n="plus" s=${14} />Schlüssel anlegen</button>`}</div>
    ${form ? html`<form class="panel" style=${{ padding: 12, display: 'grid', gap: 8, marginBottom: 12 }} onSubmit=${create}>
      <div class="form-row"><label for="tk-name">Name</label><input id="tk-name" class="input" required maxLength="80" placeholder="z. B. Claude auf dem Laptop" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div class="form-row"><label>Rechte</label><div class="seg" role="group" aria-label="Rechte">${[['read', 'Nur lesen'], ['write', 'Lesen und ändern']].map(([k, l]) => html`<button type="button" key=${k} class=${form.scope === k ? 'on' : ''} onClick=${() => setForm({ ...form, scope: k })}>${l}</button>`)}</div></div>
      <div class="form-row"><label for="tk-days">Gültig</label><select id="tk-days" class="input" value=${form.days} onChange=${(e) => setForm({ ...form, days: e.target.value })}><option value="30">30 Tage</option><option value="90">90 Tage</option><option value="365">1 Jahr</option><option value="">Unbegrenzt</option></select></div>
      ${form.scope === 'write' ? html`<p class="muted" style=${{ fontSize: 12, margin: 0 }}>Mit diesem Schlüssel kann ein Assistent Dokumente hochladen, Labels vergeben und Werte bestätigen. Löschen kann er nichts.</p>` : null}
      <div style=${{ display: 'flex', gap: 6 }}><button class="btn primary">Anlegen</button><button type="button" class="btn" onClick=${() => setForm(null)}>Abbrechen</button></div></form>` : null}
    ${items === null ? html`<p class="muted">Wird geladen …</p>` : !items.length ? html`<p class="muted">Noch kein Schlüssel.</p>`
    : items.map((tk) => html`<div key=${tk.id} class="srow"><div><div class="n">${tk.name} <span class=${'badge ' + (tk.scope === 'write' ? 'b-warn' : '')}>${tk.scope === 'write' ? 'lesen und ändern' : 'nur lesen'}</span></div>
        <div class="d num">${tk.prefix}… · angelegt ${fmtDate(tk.createdAt.slice(0, 10))}${tk.expiresAt ? ' · gültig bis ' + fmtDate(tk.expiresAt.slice(0, 10)) : ''} · ${tk.lastUsedAt ? 'zuletzt benutzt ' + new Date(tk.lastUsedAt).toLocaleString('de-DE') : 'noch nicht benutzt'}</div></div>
      <button class="btn sm danger" onClick=${() => revoke(tk)} onBlur=${() => setArmed(null)}>${armed === tk.id ? 'Wirklich widerrufen?' : 'Widerrufen'}</button></div>`)}
  </${Fragment}>`;
}

/* Addresses of the previous app that people may have bookmarked. */
const SETTINGS_ALIAS = { 'document-analysis': 'analysis', extraction: 'analysis', security: 'account', profile: 'account', 'access-tokens': 'api' };
function NotFound({ crumbs = [{ t: 'Nicht gefunden' }], title = 'Diese Seite gibt es nicht', text = 'Die Adresse ist falsch geschrieben oder die Seite wurde verschoben.', back = 'overview', backLabel = 'Zur Übersicht' }) {
  return html`<${Fragment}><${Topbar} crumbs=${crumbs} /><div class="content"><div class="empty" role="alert"><div class="ico"><${Icon} n="map-pin-off" s=${22} /></div><h3>${title}</h3><p>${text}</p><a class="btn primary" href=${BASE + back}>${backLabel}</a></div></div></${Fragment}>`;
}
function Settings({ sub, area = 'settings' }) {
  const { S, A } = useApp();
  const [cfg, setCfg] = useState(null);
  const [hw, setHw] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loadedExts, setExts] = useState(null);
  const exts = loadedExts ?? [];
  const loadAdmin = () => api('/admin/access').then((a) => (a.isAdministrator ? api('/admin/users').then((u) => setAdmin(u.users)) : setAdmin(false))).catch(() => setAdmin(false));
  useEffect(() => { api('/settings').then(setCfg).catch(() => setCfg({})); api('/settings/hardware').then(setHw).catch(() => {}); loadAdmin(); loadWebExtension().then((m) => setExts(m?.settingsSections ?? [])).catch(() => setExts([])); }, []);
  const save = async (patch) => { const prev = cfg; setCfg({ ...cfg, ...patch }); try { setCfg(await Api.patchSettings(patch)); A.toast('Gespeichert.'); } catch (e) { setCfg(prev); A.toast('Nicht gespeichert: ' + e.message); } };
  const SETTINGS_CATS = [['general', 'Allgemein', 'sliders-horizontal'], ['analysis', 'Dokumentanalyse', 'scan-text'], ['account', 'Konto und Sicherheit', 'user'], ['api', 'API und KI-Assistenten', 'plug-zap'], ...exts.filter((x) => x.scope !== 'admin').map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle'])];
  const ADMIN_CATS = admin ? [['admin', 'Benutzer der Instanz', 'users'], ['marketplace-review', 'Marktplatz-Einreichungen', 'store'], ['audit', 'Protokoll', 'scroll-text'], ...exts.filter((x) => x.scope === 'admin').map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle'])] : [];
  const seg = (k) => (k === 'admin' ? 'users' : k.replace(/^ext:/, ''));
  const CATS = area === 'admin' ? ADMIN_CATS : SETTINGS_CATS;
  // Old links such as /settings/waitlist lead to the administration area.
  useEffect(() => { if (area === 'settings' && sub && ADMIN_CATS.some((c) => seg(c[0]) === sub || (sub === 'admin' && c[0] === 'admin'))) nav('admin/' + (sub === 'admin' ? 'users' : sub), { replace: true }); }, [area, sub, ADMIN_CATS.length]);
  const known = CATS.find((c) => seg(c[0]) === sub);
  const alias = area === 'settings' ? SETTINGS_ALIAS[sub] : null;
  useEffect(() => { if (alias) nav('settings/' + alias, { replace: true }); }, [alias]);
  const cat = (known || CATS[0] || ['general'])[0];
  const setCat = (k) => nav(area + '/' + seg(k));
  const Row = ({ n, d, scope, children }) => html`<div class="srow"><div><div class="n">${n}<span class=${'scope ' + { me: 'sc-me', ws: 'sc-ws', admin: 'sc-admin' }[scope]}>${{ me: 'Nur für mich', ws: 'Arbeitsbereich', admin: 'Administration' }[scope]}</span></div><div class="d">${d}</div></div><div>${children}</div></div>`;
  const body = !cfg ? html`<p class="muted">Wird geladen …</p>` : {
    general: html`<${Row} n="Sprache" d="Oberfläche und Datumsformate." scope="me"><select class="input" value=${cfg.locale || 'de'} onChange=${(e) => save({ locale: e.target.value })}><option value="de">Deutsch</option><option value="en">English</option></select></${Row}>
      <${Row} n="Thema" d="Hell oder dunkel." scope="me"><div class="seg">${[['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => html`<button key=${k} class=${S.theme === k ? 'on' : ''} onClick=${() => { A.setTheme(k); save({ themePreference: k }); }}>${l}</button>`)}</div></${Row}>`,
    analysis: html`<${Row} n="Unsichere Werte zurückhalten" d="Werte unter der kalibrierten Schwelle landen im Eingang statt direkt in den Daten." scope="ws"><${Toggle} on=${cfg.fieldExtractionConfidenceGateEnabled !== false} set=${(v) => save({ fieldExtractionConfidenceGateEnabled: v })} label="Schwelle" /></${Row}>
      <${Row} n="Hardware" d="Docuvate rechnet lokal; eine GPU ist nicht nötig." scope="ws"><span class="num">${hw ? (hw.gpuAvailable ? 'GPU verfügbar' : 'CPU') : '—'}</span></${Row}>`,
    account: html`<${Row} n="Name" d="" scope="me"><span>${S.user?.name ?? '—'}</span></${Row}><${Row} n="E-Mail" d="" scope="me"><span>${S.user?.email ?? '—'}</span></${Row}>
      <${AccountSecurity} />`,
    api: html`<${ApiAccess} />`,
    admin: html`<${Members} users=${admin} reload=${loadAdmin} />`,
    'marketplace-review': html`<${MarketReview} />`,
    audit: html`<${AuditLog} users=${admin} />`,
  }[cat] ?? (cat.startsWith('ext:') && exts.find((x) => 'ext:' + x.id === cat) ? html`<${ExtSection} key=${cat} section=${exts.find((x) => 'ext:' + x.id === cat)} />` : null);
  const areaTitle = area === 'admin' ? 'Administration' : 'Einstellungen';
  if (area === 'admin' && !admin) return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">${admin === null ? 'Wird geladen …' : 'Nur für die Administration dieses Servers.'}</p></div></div></${Fragment}>`;
  // Sections of extensions and of the administration are known only once both have loaded.
  if (sub && !known) return loadedExts === null || admin === null || alias ? html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">Wird geladen …</p></div></div></${Fragment}>`
    : html`<${NotFound} crumbs=${[{ t: areaTitle, href: BASE + area }, { t: 'Nicht gefunden' }]} back=${area} backLabel=${'Zu: ' + areaTitle} />`;
  const title = (CATS.find((c) => c[0] === cat) || CATS[0])[1];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }, { t: title }]} /><div class="content" style=${{ overflow: 'hidden' }}><div class="st">
    <nav aria-label=${areaTitle}>${CATS.map(([k, l, ic]) => html`<button key=${k} class=${cat === k ? 'on' : ''} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${15} />${l}</button>`)}</nav>
    <div style=${{ overflow: 'auto' }}><div class="pad" style=${{ maxWidth: 820 }}><h1 style=${{ fontSize: 18, margin: '0 0 12px' }}>${title}</h1>${body}</div></div>
  </div></div></${Fragment}>`;
}

/* ---------- concept & migration ---------- */

/* ---------- app root ---------- */
/* ---------- session ---------- */
function AuthCard({ title, children, onSubmit }) {
  return html`<main class="signin">
    <form class="signin-card" onSubmit=${onSubmit} aria-label=${title}>
      <div class="signin-brand"><img src=${BASE + 'favicon.svg'} alt="" class="logo logo-img" /><b>Docuvate</b></div>
      <img class="signin-mascot" src=${BASE + 'mascot/mascot-base/mascot-base-480.webp'} alt="" />
      <h1>${title}</h1>${children}
    </form></main>`;
}

function SignIn({ onSignedIn }) {
  const [mode, setMode] = useState('password'); // password | code | forgot | sent
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const finish = async () => { const session = await getSession(); if (session) onSignedIn(session); else setError('Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.'); };
  const run = (fn) => async (e) => { e?.preventDefault(); setBusy(true); setError(null); try { await fn(); } finally { setBusy(false); } };
  const submitPassword = run(async () => { const r = await signIn(email.trim(), password); if (r === 'two-factor') { setMode('code'); return; } if (r) { setError(r); return; } await finish(); });
  const submitCode = run(async () => { const r = await verifySecondFactor(code.trim(), { backup, trustDevice: trust }); if (r) { setError(r); return; } await finish(); });
  const passkey = run(async () => { const r = await signInWithPasskey(); if (r) { setError(r); return; } await finish(); });
  const forgot = run(async () => { await authClient.requestPasswordReset({ email: email.trim(), redirectTo: location.origin + BASE + 'reset-password' }); setMode('sent'); });
  const err = error && html`<p class="signin-error" role="alert">${error}</p>`;
  if (mode === 'code') return html`<${AuthCard} title="Bestätigungscode" onSubmit=${submitCode}>
      <p class="muted" style=${{ marginTop: 0 }}>${backup ? 'Geben Sie einen Ihrer Wiederherstellungscodes ein.' : 'Geben Sie den Code aus Ihrer Authenticator-App ein.'}</p>
      <div class="form-row"><label for="signin-code">${backup ? 'Wiederherstellungscode' : 'Code'}</label><input id="signin-code" class="input" autocomplete="one-time-code" inputmode=${backup ? 'text' : 'numeric'} autoFocus required value=${code} onInput=${(e) => setCode(e.target.value)} /></div>
      <label style=${{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked=${trust} onChange=${(e) => setTrust(e.target.checked)} />Diesem Gerät 30 Tage vertrauen</label>
      ${err}<button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird geprüft …' : 'Bestätigen'}</button>
      <button type="button" class="btn ghost" onClick=${() => { setBackup(!backup); setCode(''); setError(null); }}>${backup ? 'Code aus der App verwenden' : 'Wiederherstellungscode verwenden'}</button>
    </${AuthCard}>`;
  if (mode === 'forgot' || mode === 'sent') return html`<${AuthCard} title="Passwort zurücksetzen" onSubmit=${forgot}>
      ${mode === 'sent' ? html`<p>Wenn ein Konto zu dieser Adresse existiert, ist eine E-Mail mit einem Link unterwegs. Der Link gilt eine Stunde.</p>`
      : html`<div class="form-row"><label for="forgot-email">E-Mail</label><input id="forgot-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>${err}
        <button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird gesendet …' : 'Link senden'}</button>`}
      <button type="button" class="btn ghost" onClick=${() => { setMode('password'); setError(null); }}>Zur Anmeldung</button>
    </${AuthCard}>`;
  return html`<${AuthCard} title="Anmelden" onSubmit=${submitPassword}>
      <div class="form-row"><label for="signin-email">E-Mail</label><input id="signin-email" class="input" type="email" autocomplete="username webauthn" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="form-row"><label for="signin-password">Passwort</label><input id="signin-password" class="input" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      ${err}
      <button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird angemeldet …' : 'Anmelden'}</button>
      <button type="button" class="btn" disabled=${busy} onClick=${passkey} style=${{ justifyContent: 'center' }}><${Icon} n="fingerprint" s=${15} />Mit Passkey anmelden</button>
      <button type="button" class="btn ghost" onClick=${() => { setMode('forgot'); setError(null); }}>Passwort vergessen?</button>
    </${AuthCard}>`;
}

/* Invitation link (/invite?token=…): the invited person sets a password for the new account. */
function Invite() {
  const token = queryParam('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [state, setState] = useState(token ? 'form' : 'invalid');
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault(); setError(null);
    if (password !== repeat) { setError('Die Passwörter stimmen nicht überein.'); return; }
    const res = await fetch('/api/v1/invitations/accept', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, password }) });
    if (res.ok) { setState('done'); return; }
    const body = await res.json().catch(() => ({}));
    const key = body.message || body.error || '';
    setError(String(key).includes('invitationInvalid') ? 'Die Einladung ist abgelaufen oder wurde schon verwendet.' : String(key).toLowerCase().includes('password') ? 'Das Passwort erfüllt die Richtlinie nicht.' : 'Das Konto konnte nicht eingerichtet werden.');
  }
  return html`<${AuthCard} title="Willkommen bei Docuvate" onSubmit=${submit}>
    ${state === 'invalid' ? html`<p>Dieser Einladungslink ist unvollständig.</p>` : state === 'done' ? html`<p>Ihr Konto ist eingerichtet. Melden Sie sich jetzt an.</p>`
    : html`<p class="muted" style=${{ marginTop: 0 }}>Legen Sie ein Passwort für Ihr Konto fest.</p>
      <div class="form-row"><label for="inv-1">Passwort</label><input id="inv-1" class="input" type="password" autocomplete="new-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="form-row"><label for="inv-2">Wiederholen</label><input id="inv-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      ${error && html`<p class="signin-error" role="alert">${error}</p>`}
      <button class="btn primary" type="submit" style=${{ justifyContent: 'center' }}>Konto einrichten</button>`}
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}

/* Reached from the e-mail link (#reset-password?token=…); works without a session. */
function ResetPassword() {
  const token = queryParam('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [state, setState] = useState(token ? 'form' : 'invalid');
  const [error, setError] = useState(null);
  const [minLength, setMinLength] = useState(12);
  useEffect(() => { fetch('/api/v1/auth/password-policy').then((r) => r.json()).then((p) => p.minLength && setMinLength(p.minLength)).catch(() => {}); }, []);
  useEffect(() => { if (!token) return; fetch('/api/v1/auth/password-reset/verify?' + new URLSearchParams({ token })).then((r) => r.json()).then((v) => !v.valid && setState('invalid')).catch(() => {}); }, []);
  async function submit(e) {
    e.preventDefault(); setError(null);
    if (password !== repeat) { setError('Die Passwörter stimmen nicht überein.'); return; }
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    if (err) { setError(err.code === 'INVALID_TOKEN' ? 'Der Link ist abgelaufen. Fordern Sie einen neuen an.' : err.message || 'Das Passwort erfüllt die Richtlinie nicht.'); return; }
    setState('done');
  }
  return html`<${AuthCard} title="Neues Passwort" onSubmit=${submit}>
    ${state === 'invalid' ? html`<p>Dieser Link ist ungültig oder abgelaufen.</p>` : state === 'done' ? html`<p>Ihr Passwort ist geändert. Sie können sich jetzt anmelden.</p>`
    : html`<div class="form-row"><label for="rp-1">Neues Passwort</label><input id="rp-1" class="input" type="password" autocomplete="new-password" minLength=${minLength} required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="form-row"><label for="rp-2">Wiederholen</label><input id="rp-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Mindestens ${minLength} Zeichen.</p>
      ${error && html`<p class="signin-error" role="alert">${error}</p>`}
      <button class="btn primary" type="submit" style=${{ justifyContent: 'center' }}>Passwort speichern</button>`}
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}

const SCHEMA_ICONS = ['receipt', 'zap', 'file-signature', 'shield', 'truck', 'wallet', 'wrench', 'file-text', 'landmark', 'house', 'gauge', 'car', 'heart-pulse', 'package', 'building-2', 'hand-coins', 'shopping-cart', 'hammer', 'calendar-clock', 'briefcase', 'flame', 'receipt-euro'];
const viewsOf = (list) => Object.fromEntries(list.filter((x) => x.active).map((x) => [x.id, { name: x.name, schema: x.id, icon: x.icon, cols: x.fields.map((f) => f.key) }]));
/** Replaces the prototype's sample workspace with the user's data from the API. */
function applyWorkspace(ws) {
  DOCS = ws.docs;
  SCHEMAS = ws.schemas;
  FOLDERS = ws.folders;
  LABELS = ws.labels;
  SMART = [];
  VIEWS = viewsOf(ws.schemas);
}

function Root() {
  const [session, setSession] = useState(undefined);
  const [ws, setWs] = useState(null);
  const [loadError, setLoadError] = useState(null);
  useEffect(() => { getSession().then(setSession).catch(() => setSession(null)); }, []);
  useEffect(() => onUnauthorized(() => { setSession(null); setWs(null); }), []);
  useEffect(() => {
    if (!session) return;
    setLoadError(null);
    loadWorkspace().then((w) => { applyWorkspace(w); setWs(w); }).catch((e) => setLoadError(e.message || 'Laden fehlgeschlagen'));
  }, [session]);
  const first = useRoute()[0];
  if (first === 'reset-password') return html`<${ResetPassword} />`;
  if (first === 'invite') return html`<${Invite} />`;
  if (session === undefined) return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (!session) return html`<${SignIn} onSignedIn=${setSession} />`;
  if (loadError) return html`<div class="boot">Arbeitsbereich konnte nicht geladen werden: ${loadError} <button class="btn sm" onClick=${() => setSession({ ...session })}>Erneut versuchen</button></div>`;
  if (!ws) return html`<div class="boot">Arbeitsbereich wird geladen …</div>`;
  return html`<${App} session=${session} workspace=${ws} onSignedOut=${() => { setSession(null); setWs(null); }} />`;
}

function App({ session, workspace, onSignedOut }) {
  const route = useRoute();
  const [theme, setTheme] = usePersisted('theme', 'dark');
  const [collapsed, setCollapsed] = usePersisted('collapsed', false);
  const [docs, setDocs] = useState(DOCS);
  const [schemas, setSchemas] = useState(SCHEMAS);
  const [palette, setPalette] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const schemasRef = useRef(schemas);
  const draftTimers = useRef({});
  const tagsById = useMemo(() => new Map(workspace.tags.map((t) => [t.id, t])), [workspace.tags.length]);
  const syncSchemas = (list) => { schemasRef.current = list; SCHEMAS = list; VIEWS = viewsOf(list); setSchemas(list); };
  const [dupSets, setDupSets] = useState(workspace.dupSets);
  const [, setFolderRev] = useState(0);
  const [toast, setToast] = useState(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (window.innerWidth < 820) setCollapsed(true); }, []);
  useEffect(() => { if (window.innerWidth < 820) setCollapsed(true); }, [route.join('/')]);
  const open = useMemo(() => openItems(docs), [docs]);
  const queueRef = useRef([]);
  // Decided values stay in the list (ticked off); new documents and deleted ones are followed.
  const reviewQueue = useMemo(() => {
    const has = (it) => docs.find((d) => d.id === it.docId)?.fields.some((x) => x.key === it.key);
    const q = queueRef.current.filter(has);
    for (const d of docs) for (const fl of d.fields) if (!d.dupOf && ((fl.st === 'missing' && !fl.notPresent) || (fl.st === 'extracted' && fl.conf < 0.85)) && !q.some((x) => x.docId === d.id && x.key === fl.key)) q.push({ id: d.id + ':' + fl.key, docId: d.id, key: fl.key });
    queueRef.current = q;
    return q;
  }, [docs]);
  const jobs = useMemo(() => docs.filter((d) => ['uploaded', 'queued', 'processing', 'failed'].includes(d.state)).slice(0, 8).map((d) => ({ id: d.id, title: d.state === 'failed' ? `${d.title}: Analyse fehlgeschlagen` : `${d.title} wird analysiert`, when: d.state === 'failed' ? (d.note || '') : 'läuft', state: d.state === 'failed' ? 'failed' : undefined })), [docs]);
  const showToast = (text, undo, ms) => { setToast({ text, undo, ms, id: uid() }); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.ms ?? 4500); return () => clearTimeout(t); }, [toast]);
  const refreshTags = async () => { const r = await Api.listTags(); workspace.tags = r.items ?? []; LABELS = workspace.tags.filter((t) => !t.isInbox).map((t) => t.name); setFolderRev((n) => n + 1); };
  const reload = async (id) => { const fresh = await loadDocument(id, schemas); setDocs((ds) => ds.map((d) => (d.id === id ? fresh : d))); return fresh; };
  const guard = async (fn) => { try { await fn(); } catch (e) { showToast(`Nicht gespeichert: ${e.message || 'Fehler'}`); } };
  // Documents in analysis are refreshed in the background until they settle.
  const busyIds = docs.filter((d) => ['uploaded', 'queued', 'processing'].includes(d.state)).map((d) => d.id).join(',');
  useEffect(() => {
    if (!busyIds) return undefined;
    const t = setInterval(() => { busyIds.split(',').forEach((id) => reload(id).catch(() => {})); }, 4000);
    return () => clearInterval(t);
  }, [busyIds]);
  const A = {
    setTheme, setCollapsed, setPalette, setImportOpen, toast: showToast,
    async signOut() { await signOut(); onSignedOut(); },
    reload,
    async decide(docId, key, kind, value) {
      const d = docs.find((x) => x.id === docId); const fl = d?.fields.find((x) => x.key === key);
      if (!d || !fl) return;
      const apiKey = fl.apiKey || key;
      const lbl = { confirm: 'bestätigt', correct: 'korrigiert', reject: 'verworfen', absent: 'als nicht vorhanden markiert', reopen: 'wieder geöffnet' }[kind];
      await guard(async () => {
        if (kind === 'confirm') await Api.confirmField(docId, apiKey, fl.raw ?? fl.value);
        else if (kind === 'correct') await Api.writeField(d, apiKey, value, true);
        else if (kind === 'absent') await Api.writeField(d, apiKey, '', true);
        else if (kind === 'reject') await Api.writeField(d, apiKey, '', false);
        else if (kind === 'reopen') await Api.writeField(d, apiKey, fl.raw ?? '', false);
        await reload(docId);
        showToast(`Wert ${lbl}.`, kind === 'reopen' ? undefined : async () => { await guard(async () => { await Api.writeField(d, apiKey, fl.raw ?? '', fl.st === 'confirmed'); await reload(docId); }); });
      });
    },
    async confirmSafe(pairs) {
      await guard(async () => {
        for (const [id, key] of pairs) { const fl = docs.find((x) => x.id === id)?.fields.find((x) => x.key === key); if (fl) await Api.confirmField(id, fl.apiKey || key, fl.raw ?? fl.value); }
        await Promise.all([...new Set(pairs.map(([id]) => id))].map(reload));
        showToast(`${pairs.length} Werte gesammelt bestätigt.`);
      });
    },
    async retry(id) { await guard(async () => { await Api.requeue(id); await reload(id); showToast('Analyse neu gestartet. Sie läuft im Hintergrund.'); }); },
    async publish(id) {
      const d = docs.find((x) => x.id === id);
      if (!d?.schema) { showToast('Ohne Schema gibt es keine Daten zum Veröffentlichen.'); return; }
      await guard(async () => { await Api.publishRows(d.schema, [id]); await reload(id); showToast('Revision veröffentlicht. Sie ist ab jetzt unveränderlich.'); });
    },
    async setSchema(id, sid) {
      const sc = schemas.find((x) => x.id === sid); const tagId = sc?.assign.labelIds[0];
      if (!tagId) { showToast('Dieses Schema gilt ohne Label bereits für alle Dokumente.'); return; }
      await guard(async () => { await Api.addLabel(id, tagId); await Api.requeue(id); await reload(id); showToast('Schema zugeordnet; Felder werden gesucht.'); });
    },
    async setLabels(id, names) {
      const d = docs.find((x) => x.id === id); if (!d) return;
      const byName = new Map(workspace.tags.map((t) => [t.name, t.id]));
      const add = names.filter((n) => !d.labels.includes(n)), del = d.labels.filter((n) => !names.includes(n));
      await guard(async () => { for (const n of add) if (byName.has(n)) await Api.addLabel(id, byName.get(n)); for (const n of del) if (byName.has(n)) await Api.removeLabel(id, byName.get(n)); await reload(id); });
    },
    async createFolder(name, parentId) {
      try { const f = await Api.createFolder(name, parentId); const node = { id: f.id, name: f.name, icon: 'folder' }; const parent = parentId && FOLDERS.find((x) => x.id === parentId); if (parent) parent.children = [...(parent.children || []), node]; else FOLDERS.push(node); setFolderRev((r) => r + 1); showToast(`Ordner „${f.name}“ angelegt.`); return f.id; }
      catch (e) { showToast(`Ordner nicht angelegt: ${e.message}`); return null; }
    },
    async adoptLabelSet(id, names) {
      try {
        const r = await Api.adoptLabelSet(id, names);
        await refreshTags();
        showToast([r.created && `${r.created} Label${r.created === 1 ? '' : 's'} angelegt`, r.updated && `${r.updated} ergänzt`].filter(Boolean).join(', ') + '. Erste Vorschläge kommen im Hintergrund.');
        return r;
      } catch (e) { showToast('Nicht übernommen: ' + e.message); return null; }
    },
    async updateLabel(id, patch) {
      try { const t = await Api.patchLabel(id, patch); workspace.tags = workspace.tags.map((x) => (x.id === id ? t : x)); setFolderRev((r) => r + 1); return t; }
      catch (e) { showToast('Label nicht gespeichert: ' + e.message); return null; }
    },
    async createLabel(name) {
      try { const t = await Api.createLabel(name); workspace.tags.push(t); LABELS.push(t.name); setFolderRev((r) => r + 1); showToast(`Label „${t.name}“ angelegt.`); }
      catch (e) { showToast('Label nicht angelegt: ' + e.message); }
    },
    deleteDocs(ids) {
      const order = docs.map((d) => d.id);
      const removed = docs.filter((d) => ids.includes(d.id));
      if (!removed.length) return;
      const restore = (back) => setDocs((ds) => [...ds, ...back].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
      setDocs((ds) => ds.filter((d) => !ids.includes(d.id)));
      const pending = { ids: removed.map((d) => d.id) };
      pending.timer = setTimeout(async () => {
        pendingDeletes.delete(pending);
        const results = await Promise.allSettled(pending.ids.map((id) => deleteDocumentNow(id)));
        const failed = removed.filter((_, i) => results[i].status === 'rejected');
        if (failed.length) { restore(failed); showToast(`${failed.length === 1 ? `„${failed[0].title}“ wurde` : `${failed.length} Dokumente wurden`} nicht gelöscht. Bitte erneut versuchen.`); }
      }, DELETE_GRACE_MS);
      pendingDeletes.add(pending);
      showToast(removed.length === 1 ? `„${removed[0].title}“ gelöscht.` : `${removed.length} Dokumente gelöscht.`, () => { clearTimeout(pending.timer); pendingDeletes.delete(pending); restore(removed); }, DELETE_GRACE_MS - 500);
    },
    async moveDocs(ids, folderId) { await guard(async () => { await Api.moveDocuments(ids, folderId); await Promise.all(ids.map(reload)); showToast(`${ids.length} verschoben.`); }); },
    async updateDoc(id, patch) { await guard(async () => { await Api.patchDocument(id, patch); await reload(id); }); },
    async importFiles(files, folderId) {
      if (!files.length) return;
      let ok = 0; const failed = [];
      for (const f of files) {
        try { const dto = await Api.uploadFile(f, folderId); ok++; setDocs((ds) => [{ id: dto.id, title: dto.title || dto.filename, file: dto.filename, folder: dto.folderId ?? 'all', schema: null, labels: [], state: 'queued', date: (dto.createdAt || '').slice(0, 10), pages: null, size: '', from: '—', fields: [], mime: dto.mimeType, api: dto }, ...ds]); }
        catch (e) { failed.push(`${f.name}: ${e.message}`); }
      }
      showToast(failed.length ? `${ok} importiert, ${failed.length} abgelehnt – ${failed[0]}` : `${ok} ${ok === 1 ? 'Datei' : 'Dateien'} importiert. Die Analyse läuft im Hintergrund.`);
    },
    async resolveDup(setId, action) {
      const set = dupSets.find((x) => x.setId === setId); if (!set) return;
      await guard(async () => {
        await Api.decideDuplicateSet(setId, action);
        const rest = dupSets.filter((x) => x.setId !== setId); setDupSets(rest);
        const ids = set.documents.map((m) => m.documentId);
        const fresh = await Promise.all(ids.map((id) => loadDocument(id, schemas).catch(() => null)));
        setDocs((ds) => { const next = ds.map((d) => fresh.find((f) => f && f.id === d.id) || d); markDuplicates(next, rest); return [...next]; });
        showToast(action === 'archive' ? 'Ältere Exemplare archiviert.' : 'Als eigenständige Dokumente behalten.');
      });
    },
    async newSchema(name, icon = 'file-text', from, catalog) {
      try {
        const dto = await Api.createSchema({ name, icon: SCHEMA_ICONS.includes(icon) ? icon : 'file-text', description: from?.desc ?? '', draft: from ? toDraft(from) : { fields: [], labelIds: [] }, ...(catalog ? { catalog } : {}) });
        syncSchemas([...schemasRef.current, mapSchema(dto, tagsById)]); return dto.id;
      } catch (e) { showToast('Schema nicht angelegt: ' + e.message); return null; }
    },
    updateSchema(id, patch) {
      const next = schemasRef.current.map((x) => (x.id === id ? { ...x, ...patch } : x));
      syncSchemas(next);
      clearTimeout(draftTimers.current[id]);
      draftTimers.current[id] = setTimeout(async () => {
        const sc = schemasRef.current.find((x) => x.id === id); if (!sc) return;
        try { const dto = await Api.patchSchema(id, { name: sc.name, description: sc.desc, icon: SCHEMA_ICONS.includes(sc.icon) ? sc.icon : undefined, draft: toDraft(sc) }); const fresh = mapSchema(dto, tagsById); syncSchemas(schemasRef.current.map((x) => (x.id === id ? { ...fresh, fields: x.fields } : x))); }
        catch (e) { showToast('Entwurf nicht gespeichert: ' + e.message); }
      }, 600);
    },
    async applyCatalogUpdate(id, entry) {
      clearTimeout(draftTimers.current[id]);
      const sc = schemasRef.current.find((x) => x.id === id); if (!sc) return;
      const have = new Set(sc.fields.map((f) => f.key));
      const fields = [...sc.fields, ...catalogFrom(entry).fields.filter((f) => !have.has(f.key))];
      try {
        const dto = await Api.patchSchema(id, { name: sc.name, description: sc.desc, draft: toDraft({ ...sc, fields }), catalogVersion: entry.version });
        syncSchemas(schemasRef.current.map((x) => (x.id === id ? { ...mapSchema(dto, tagsById), dirty: true } : x)));
        showToast(`Auf Version ${entry.version} aktualisiert. Prüfen Sie die neuen Felder und aktivieren Sie dann die nächste Schema-Version.`);
      } catch (e) { showToast('Nicht aktualisiert: ' + e.message); }
    },
    async activateSchema(id, note) {
      clearTimeout(draftTimers.current[id]);
      const sc = schemasRef.current.find((x) => x.id === id);
      await guard(async () => {
        await Api.patchSchema(id, { name: sc.name, description: sc.desc, draft: toDraft(sc) });
        const dto = await Api.publishSchema(id, note); syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x)));
        showToast('Neue Version aktiviert. Passende Dokumente werden im Hintergrund neu bewertet; Bestätigungen bleiben.');
      });
    },
    async activateVersion(id, version) {
      await guard(async () => { const dto = await Api.activateSchemaVersion(id, version); syncSchemas(schemasRef.current.map((x) => (x.id === id ? mapSchema(dto, tagsById) : x))); showToast(`Version ${version} ist aktiv.`); });
    },
  };
  const user = session.user;
  const S = { theme, collapsed, docs, schemas, open, reviewQueue, jobs, user, dupSets, stats: workspace.stats, tags: workspace.tags };
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); }
      else if (e.key === 'Escape') { setPalette(false); setImportOpen(false); }
      else if (!e.target.closest('input,textarea,select') && !e.metaKey && !e.ctrlKey && route[0] !== 'doc' && route[0] !== 'review') { if (e.key === '[') setCollapsed((c) => !c); if (e.key.toLowerCase() === 'i') setImportOpen(true); }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [route]);
  const [r0, r1, r2] = route;
  let screen;
  if (r0 === 'doc' && docs.find((d) => d.id === r1)) screen = html`<${Editor} key=${r1} docId=${r1} focusKey=${r2} />`;
  else if (r0 === 'inbox') screen = html`<${Inbox} sub=${r1} />`;
  else if (r0 === 'documents') screen = html`<${Library} sub=${r1} />`;
  else if (r0 === 'review') screen = html`<${Review} sub=${r1} />`;
  else if (r0 === 'duplicates') screen = html`<${Duplicates} />`;
  else if (r0 === 'deadlines') screen = html`<${Deadlines} />`;
  else if (r0 === 'data') screen = html`<${DataViews} key=${r1} sub=${r1} />`;
  else if (r0 === 'schemas' && r1 === 'wizard') screen = html`<${SchemaWizard} />`;
  else if (r0 === 'schemas' && r1 === 'gallery') screen = html`<${Marketplace} key="m-s" tab="schemas" />`;
  else if (r0 === 'marketplace') screen = html`<${Marketplace} key=${'m-' + (r1 || 'schemas')} tab=${r1 === 'labels' ? 'labels' : 'schemas'} />`;
  else if (r0 === 'schemas') screen = html`<${SchemaLibrary} sub=${r1} />`;
  else if (r0 === 'schema') screen = html`<${SchemaEditor} key=${r1} id=${r1} sub=${r2} />`;
  else if (r0 === 'labels') screen = html`<${LabelsScreen} />`;
  else if (r0 === 'connectors') screen = html`<${Connectors} />`;
  else if (r0 === 'settings') screen = html`<${Settings} sub=${r1} />`;
  else if (r0 === 'admin') screen = html`<${Settings} sub=${r1} area="admin" />`;
  else if (r0 === 'overview') screen = html`<${Overview} />`;
  else if (r0 === 'doc') screen = html`<${NotFound} crumbs=${[{ t: 'Dokumente', href: BASE + 'documents' }, { t: 'Nicht gefunden' }]} title="Dokument nicht gefunden" text="Es wurde gelöscht oder gehört zu einem anderen Arbeitsbereich." back="documents" backLabel="Zu den Dokumenten" />`;
  else screen = html`<${NotFound} />`;
  return html`<${Ctx.Provider} value=${{ S, A, route }}><div class="app"><${Sidebar} /><main class="main">${screen}</main></div>
    ${palette && html`<${Palette} />`}${importOpen && html`<${ImportDrawer} />`}
    ${toast && html`<div class="toast" role="status"><span>${toast.text}</span>${toast.undo ? html`<button class="btn sm" onClick=${() => { toast.undo(); setToast(null); }}>Rückgängig</button>` : null}<button class="icon-btn" aria-label="Schließen" onClick=${() => setToast(null)}><${Icon} n="x" s=${14} /></button></div>`}
  </${Ctx.Provider}>`;
}

/* A render error must not leave a blank page: report it, keep the user's place, offer a reload. */
class CrashBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { reportError(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return html`<div class="empty" style=${{ marginTop: '18vh' }}><h3>Hier ist etwas schiefgelaufen</h3><p>Der Fehler wurde gemeldet. Ihre gespeicherten Daten sind nicht betroffen.</p><div style=${{ display: 'flex', gap: 8, justifyContent: 'center' }}><button class="btn primary" onClick=${() => location.reload()}>Neu laden</button><a class="btn" href=${BASE}>Zur Startseite</a></div></div>`;
  }
}
{
  const boot = document.getElementById('boot');
  try { createRoot(document.getElementById('root')).render(html`<${CrashBoundary}><${Root} /></${CrashBoundary}>`); if (boot) boot.remove(); }
  catch (err) { if (boot) boot.textContent = 'Docuvate konnte nicht starten: ' + err.message; }
}


