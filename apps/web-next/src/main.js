// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Docuvate Next web app. Started as a 1:1 port of the "Docuvate Next" prototype; the sample data
 * is replaced by the Docuvate API screen by screen (see docs/web-next.md). */
import './styles.css';

import htm from 'htm';
import { icons as lucideIcons } from 'lucide';
import React, {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createRoot } from 'react-dom/client';

import { buildObjects, loadLayout, loadPages, pageText } from './editor/documentLayout.js';
import { editCell, loadRegions, overlap, regionToObject, removeObject, saveObject } from './editor/regions.js';

import { api, onUnauthorized } from './api/client.js';
import { getSession, initials, signIn, signOut } from './api/session.js';
import * as Api from './api/actions.js';
import { downloadCsv } from './lib-csv.js';
import { loadDocument, loadWorkspace, markDuplicates } from './api/workspace.js';

const html = htm.bind(React.createElement);
const BASE = import.meta.env.BASE_URL;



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

/* ---------- sample workspace (fictional) ---------- */
let FOLDERS = [
  { id: 'all', name: 'Alle Dokumente', icon: 'files' },
  { id: 'fin', name: 'Finanzen', icon: 'folder', children: [{ id: 'fin-in', name: 'Eingangsrechnungen' }, { id: 'fin-bank', name: 'Kontoauszüge' }] },
  { id: 'imm', name: 'Immobilien', icon: 'folder', children: [{ id: 'imm-ener', name: 'Energie' }, { id: 'imm-miet', name: 'Mietverträge' }] },
  { id: 'vers', name: 'Versicherungen', icon: 'folder' },
  { id: 'anl', name: 'Technische Anlagen', icon: 'folder' },
];
let SMART = [
  { id: 's-due', name: 'Fällig in 14 Tagen', icon: 'alarm-clock' },
  { id: 's-chf', name: 'Rechnungen in CHF', icon: 'sparkles' },
];
let LABELS = ['Rechnung', 'Energie', 'Vertrag', 'Versicherung', 'Wartung', 'Steuer', 'Kontoauszug'];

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

function f(key, label, value, conf, st = 'extracted', extra = {}) {
  return { key, label, value, conf, st, ...extra }; // st: extracted | suggested | confirmed | corrected | missing | rejected
}
let DOCS = [
  { id: 'd1', title: 'Rechnung 2026-1187', file: 'RE_2026-1187_Moebelwerk.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'review', date: '2026-11-28', pages: 2, size: '214 KB', from: 'Möbelwerk Lindtal GmbH',
    fields: [f('number', 'Rechnungsnummer', '2026-1187', 0.99, 'confirmed'), f('date', 'Rechnungsdatum', '2026-11-28', 0.97), f('vendor', 'Lieferant', 'Möbelwerk Lindtal GmbH', 0.95), f('total', 'Gesamtbetrag', 4815.45, 0.64, 'extracted', { cur: 'EUR', alt: [{ v: 4046.6, why: 'Nettobetrag, Zeile „Summe netto“', c: 0.31 }] }), f('tax', 'Steuerbetrag', 768.85, 0.91, 'extracted', { cur: 'EUR' }), f('due', 'Fälligkeit', null, 0, 'missing'), f('iban', 'IBAN', 'DE21 3705 0198 0012 3456 78', 0.88)],
    rows: [['Schreibtisch Eiche, 180 cm', 2, 'Stk', 1240, 19, 2480], ['Rollcontainer', 2, 'Stk', 389.3, 19, 778.6], ['Montage', 6, 'Std', 79, 19, 474], ['Lieferpauschale', 1, 'psch', 314, 19, 314]] },
  { id: 'd2', title: 'Jahresabrechnung Strom 2026', file: 'Stadtwerke_Nordhafen_Abrechnung.pdf', folder: 'imm-ener', schema: 'energy', labels: ['Energie'], state: 'review', date: '2026-11-20', pages: 4, size: '688 KB', from: 'Stadtwerke Nordhafen',
    fields: [f('meter', 'Zählernummer', '1ESY 1160 4473 21', 0.93), f('period', 'Abrechnungszeitraum', '01.11.2025 – 31.10.2026', 0.9), f('usage', 'Verbrauch', 3412, 0.58, 'extracted', { unit: 'kWh', alt: [{ v: 3142, why: 'Vorjahr, Spalte „2024/25“', c: 0.37 }] }), f('amount', 'Rechnungsbetrag', 1286.4, 0.94, 'extracted', { cur: 'EUR' }), f('advance', 'Neuer Abschlag', 112, 0.86, 'extracted', { cur: 'EUR' })] },
  { id: 'd3', title: 'Honorarnote November', file: 'Berger_Roth_Honorarnote_11.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'review', date: '2026-11-30', pages: 1, size: '96 KB', from: 'Kanzlei Berger & Roth',
    fields: [f('number', 'Rechnungsnummer', 'HN-2611-044', 0.98), f('date', 'Rechnungsdatum', '2026-11-30', 0.6, 'extracted', { alt: [{ v: '2026-11-03', why: 'Leistungsdatum im Betreff', c: 0.35 }] }), f('vendor', 'Lieferant', 'Kanzlei Berger & Roth', 0.97), f('total', 'Gesamtbetrag', 1904, 0.95, 'confirmed', { cur: 'CHF' }), f('due', 'Fälligkeit', '2026-12-30', 0.82)] },
  { id: 'd4', title: 'Police Betriebshaftpflicht', file: 'Hanse_Versicherung_Police_BH.pdf', folder: 'vers', schema: 'policy', labels: ['Versicherung'], state: 'ready', date: '2026-10-02', pages: 6, size: '1,1 MB', from: 'Hanse Versicherung AG',
    fields: [f('policy', 'Policennummer', 'BH-88 214 097', 0.99, 'confirmed'), f('start', 'Beginn', '2026-11-01', 0.96, 'confirmed'), f('premium', 'Jahresprämie', 1480.2, 0.97, 'confirmed', { cur: 'EUR' })] },
  { id: 'd5', title: 'Mietvertrag Gewerbeeinheit 3', file: 'Mietvertrag_GE3_Hafenstrasse.pdf', folder: 'imm-miet', schema: 'contract', labels: ['Vertrag'], state: 'published', date: '2026-03-15', pages: 14, size: '2,4 MB', from: 'Hafen Immobilien KG',
    fields: [f('parties', 'Vertragspartner', 'Hafen Immobilien KG', 0.98, 'confirmed'), f('start', 'Vertragsbeginn', '2026-04-01', 0.99, 'confirmed'), f('rent', 'Monatsmiete', 2350, 0.99, 'confirmed', { cur: 'EUR' }), f('notice', 'Kündigungsfrist', '6 Monate', 0.9, 'confirmed')] },
  { id: 'd6', title: 'Wartungsbericht Wärmepumpe', file: 'Wartung_WP_2026-11.pdf', folder: 'anl', schema: null, labels: ['Wartung'], state: 'partial', date: '2026-11-18', pages: 3, size: '540 KB', from: 'Kältetechnik Ostsee', fields: [] , note: 'Klassifikation unsicher: Wartungsbericht (0,52) oder Angebot (0,41).' },
  { id: 'd7', title: 'Scan_20261209_0931', file: 'Scan_20261209_0931.pdf', folder: 'all', schema: null, labels: [], state: 'failed', date: '2026-12-09', pages: 2, size: '3,8 MB', from: '—', fields: [], note: 'Texterkennung abgebrochen: Seite 2 ist leer oder unlesbar (Kontrast zu gering).' },
  { id: 'd8', title: 'Rechnung 88120', file: 'Elektro_Hansen_88120.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'processing', date: '2026-12-10', pages: 1, size: '120 KB', from: 'Elektro Hansen', fields: [], stage: 4 },
  { id: 'd9', title: 'Gasabrechnung 2026', file: 'Stadtwerke_Nordhafen_Gas.pdf', folder: 'imm-ener', schema: 'energy', labels: ['Energie'], state: 'ready', date: '2026-11-21', pages: 3, size: '602 KB', from: 'Stadtwerke Nordhafen',
    fields: [f('meter', 'Zählernummer', 'G 7719 0032', 0.97, 'confirmed'), f('period', 'Abrechnungszeitraum', '01.11.2025 – 31.10.2026', 0.95, 'confirmed'), f('usage', 'Verbrauch', 1186, 0.96, 'confirmed', { unit: 'm³' }), f('amount', 'Rechnungsbetrag', 1742.9, 0.97, 'confirmed', { cur: 'EUR' })] },
  { id: 'd10', title: 'Rechnung 2026-1153', file: 'RE_2026-1153_Moebelwerk.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'published', date: '2026-10-29', pages: 1, size: '188 KB', from: 'Möbelwerk Lindtal GmbH',
    fields: [f('number', 'Rechnungsnummer', '2026-1153', 0.99, 'confirmed'), f('date', 'Rechnungsdatum', '2026-10-29', 0.99, 'confirmed'), f('vendor', 'Lieferant', 'Möbelwerk Lindtal GmbH', 0.99, 'confirmed'), f('total', 'Gesamtbetrag', 1309, 0.98, 'corrected', { cur: 'EUR' }), f('due', 'Fälligkeit', '2026-11-28', 0.95, 'confirmed')] },
  { id: 'd11', title: 'Kontoauszug 11/2026', file: 'Kontoauszug_2026_11.pdf', folder: 'fin-bank', schema: null, labels: ['Kontoauszug'], state: 'queued', date: '2026-12-01', pages: 5, size: '410 KB', from: 'Förde Sparkasse', fields: [] },
  { id: 'd12', title: 'Rechnung 2026-1187 (Kopie)', file: 'RE_2026-1187_scan.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'review', date: '2026-11-28', pages: 2, size: '1,9 MB', from: 'Möbelwerk Lindtal GmbH', dupOf: 'd1',
    fields: [f('number', 'Rechnungsnummer', '2026-1187', 0.97), f('total', 'Gesamtbetrag', 4815.45, 0.9, 'extracted', { cur: 'EUR' })] },
  { id: 'd13', title: 'Lieferschein LS-55102', file: 'Lieferschein_LS-55102.pdf', folder: 'fin-in', schema: null, labels: [], state: 'review', date: '2026-11-26', pages: 1, size: '84 KB', from: 'Möbelwerk Lindtal GmbH', fields: [], note: 'Nicht klassifiziert: kein Schema passt sicher.' },
  { id: 'd14', title: 'Rechnung RE-40211', file: 'Druckerei_Wellen_RE-40211.pdf', folder: 'fin-in', schema: 'invoice', labels: ['Rechnung'], state: 'ready', date: '2026-11-12', pages: 1, size: '140 KB', from: 'Druckerei Wellen',
    fields: [f('number', 'Rechnungsnummer', 'RE-40211', 0.99, 'confirmed'), f('date', 'Rechnungsdatum', '2026-11-12', 0.98, 'confirmed'), f('vendor', 'Lieferant', 'Druckerei Wellen', 0.99, 'confirmed'), f('total', 'Gesamtbetrag', 612.38, 0.97, 'confirmed', { cur: 'EUR' }), f('due', 'Fälligkeit', '2026-12-12', 0.96, 'confirmed')] },
];

const FIELD_TYPES = [
  { id: 'text', label: 'Text', icon: 'type' }, { id: 'integer', label: 'Ganzzahl', icon: 'hash' }, { id: 'decimal', label: 'Dezimalzahl', icon: 'sigma' },
  { id: 'date', label: 'Datum', icon: 'calendar' }, { id: 'daterange', label: 'Zeitraum', icon: 'calendar-range' }, { id: 'boolean', label: 'Ja/Nein', icon: 'toggle-left' },
  { id: 'enum', label: 'Auswahl', icon: 'list' }, { id: 'currency', label: 'Geldbetrag', icon: 'euro' }, { id: 'quantity', label: 'Menge + Einheit', icon: 'gauge' },
  { id: 'person', label: 'Person', icon: 'user' }, { id: 'org', label: 'Organisation', icon: 'building-2' }, { id: 'address', label: 'Adresse', icon: 'map-pin' },
  { id: 'bank', label: 'Bankverbindung', icon: 'landmark' }, { id: 'ref', label: 'Referenz-ID', icon: 'fingerprint' },
];
const typeOf = (id) => FIELD_TYPES.find((t) => t.id === id) || FIELD_TYPES[0];
const sf = (id, name, type, req = false, extra = {}) => ({ id, name, key: id, type, required: req, card: 'one', desc: '', pos: [], neg: [], norm: '', valid: '', policy: 'review-below', threshold: 0.85, evidence: true, ...extra });
let SCHEMAS = [
  { id: 'invoice', name: 'Eingangsrechnung', icon: 'receipt-text', desc: 'Rechnungen von Lieferanten mit Positionen und Zahlungsdaten.', version: 4, active: true, docs: 312, quality: 0.94,
    fields: [sf('number', 'Rechnungsnummer', 'ref', true, { desc: 'Eindeutige Nummer, die der Lieferant der Rechnung gibt.', pos: ['2026-1187', 'RE-40211'], neg: ['Kundennummer 10042', 'Auftragsnummer'] }), sf('date', 'Rechnungsdatum', 'date', true, { desc: 'Ausstellungsdatum der Rechnung, nicht Leistungs- oder Lieferdatum.', norm: 'ISO 8601' }), sf('vendor', 'Lieferant', 'org', true), sf('total', 'Gesamtbetrag', 'currency', true, { desc: 'Bruttobetrag inklusive Steuer, den der Empfänger zahlen soll.', valid: 'Summe Positionen + Steuer ≈ Gesamtbetrag (±0,05)', threshold: 0.9 }), sf('tax', 'Steuerbetrag', 'currency'), sf('due', 'Fälligkeit', 'date', false, { desc: 'Datum, bis zu dem gezahlt werden muss. Fehlt oft; dann aus Zahlungsziel ableiten.' }), sf('iban', 'IBAN', 'bank')],
    tables: [{ id: 'items', name: 'Positionen', desc: 'Eine Zeile pro berechneter Leistung oder Ware.', card: 'many', cols: [{ id: 'desc', name: 'Beschreibung', type: 'text', required: true }, { id: 'qty', name: 'Menge', type: 'decimal', required: true }, { id: 'unit', name: 'Einheit', type: 'enum', required: false }, { id: 'price', name: 'Einzelpreis', type: 'currency', required: true }, { id: 'taxrate', name: 'Steuersatz', type: 'decimal', required: false }, { id: 'line', name: 'Gesamt', type: 'currency', required: true }] }],
    assign: { labels: ['Rechnung'], types: ['Rechnung'], learned: true, manual: true },
    versions: [{ v: 4, date: '2026-11-02', who: 'Thomas F.', note: 'Fälligkeit optional, IBAN ergänzt', active: true }, { v: 3, date: '2026-09-14', who: 'Thomas F.', note: 'Positionen: Steuersatz-Spalte' }, { v: 2, date: '2026-06-01', who: 'Felix M.', note: 'Gesamtbetrag Pflicht' }] },
  { id: 'energy', name: 'Energieabrechnung', icon: 'zap', desc: 'Strom-, Gas- und Wärmeabrechnungen mit Verbrauch und Abschlag.', version: 2, active: true, docs: 48, quality: 0.88,
    fields: [sf('meter', 'Zählernummer', 'ref', true), sf('period', 'Abrechnungszeitraum', 'daterange', true), sf('usage', 'Verbrauch', 'quantity', true, { desc: 'Verbrauch im Abrechnungszeitraum, nicht Vorjahr.' }), sf('amount', 'Rechnungsbetrag', 'currency', true), sf('advance', 'Neuer Abschlag', 'currency')],
    tables: [], assign: { labels: ['Energie'], types: ['Energieabrechnung'], learned: true, manual: true }, versions: [{ v: 2, date: '2026-10-20', who: 'Thomas F.', note: 'Verbrauch als Menge + Einheit', active: true }, { v: 1, date: '2026-05-03', who: 'Thomas F.', note: 'Erste Version' }] },
  { id: 'contract', name: 'Mietvertrag', icon: 'file-signature', desc: 'Gewerbliche Mietverträge mit Fristen und Mietkonditionen.', version: 1, active: true, docs: 9, quality: 0.91,
    fields: [sf('parties', 'Vertragspartner', 'org', true, { card: 'many' }), sf('start', 'Vertragsbeginn', 'date', true), sf('rent', 'Monatsmiete', 'currency', true), sf('notice', 'Kündigungsfrist', 'text')], tables: [], assign: { labels: ['Vertrag'], types: ['Mietvertrag'], learned: false, manual: true }, versions: [{ v: 1, date: '2026-03-20', who: 'Thomas F.', note: 'Erste Version', active: true }] },
  { id: 'policy', name: 'Versicherungspolice', icon: 'shield', desc: 'Policen mit Beginn, Prämie und Deckung.', version: 1, active: false, docs: 6, quality: null,
    fields: [sf('policy', 'Policennummer', 'ref', true), sf('start', 'Beginn', 'date', true), sf('premium', 'Jahresprämie', 'currency', true)], tables: [], assign: { labels: ['Versicherung'], types: [], learned: false, manual: true }, versions: [{ v: 1, date: '2026-10-05', who: 'Thomas F.', note: 'Entwurf' }] },
];
const TEMPLATES = [{ id: 't-delivery', name: 'Lieferschein', icon: 'truck' }, { id: 't-payslip', name: 'Lohnabrechnung', icon: 'wallet' }, { id: 't-asset', name: 'Anlagenprotokoll', icon: 'wrench' }];


/* ---------- app context ---------- */
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);
function nav(hash) { if (location.hash !== '#' + hash) location.hash = hash; }
function useRoute() {
  const read = () => (location.hash.replace(/^#/, '') || 'overview').split('/');
  const [r, setR] = useState(read);
  useEffect(() => { const on = () => setR(read()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return r;
}

/* open work derived from documents: what needs a person */
function openItems(docs) {
  const items = [];
  for (const d of docs) {
    if (d.state === 'failed') items.push({ id: d.id + ':fail', doc: d, kind: 'error', title: 'Texterkennung erneut starten', detail: d.note, icon: 'triangle-alert', tone: 'err' });
    if (d.dupOf) items.push({ id: d.id + ':dup', doc: d, kind: 'duplicate', title: 'Mögliches Duplikat prüfen', detail: `Sehr ähnlich wie „${docs.find((x) => x.id === d.dupOf)?.title}“`, icon: 'copy', tone: 'warn' });
    if (!d.schema && d.state !== 'failed' && d.state !== 'queued' && d.state !== 'processing') items.push({ id: d.id + ':cls', doc: d, kind: 'classify', title: 'Dokumenttyp bestimmen', detail: d.note || 'Kein Schema zugeordnet', icon: 'shapes', tone: 'info' });
    for (const fl of d.fields || []) {
      if (d.dupOf) continue;
      if (fl.st === 'missing') items.push({ id: d.id + ':' + fl.key, doc: d, field: fl, kind: 'missing', title: `${fl.label} fehlt`, detail: `${d.title} · Pflichtfeld laut Schema nicht gefunden`, icon: 'circle-dashed', tone: 'warn' });
      else if (fl.st === 'extracted' && fl.conf < 0.85) items.push({ id: d.id + ':' + fl.key, doc: d, field: fl, kind: 'uncertain', title: `${fl.label} bestätigen`, detail: `${d.title} · ${fl.alt ? 'zwei Kandidaten' : 'Konfidenz ' + pct(fl.conf)}`, icon: 'circle-help', tone: 'acc' });
    }
  }
  return items;
}

/* ---------- shared bits ---------- */
const Badge = ({ state }) => { const s = STATE[state]; return html`<span class=${'badge ' + s.cls}><span class="state-dot" style=${{ background: s.dot }}></span>${s.label}</span>`; };
const Sim = ({ t = 'simuliert' }) => html`<span class="sim" title="Im Prototyp nachgestellt, nicht die echte Analyse"><${Icon} n="flask-conical" s=${11} />${t}</span>`;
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
const NAV = [
  { h: 'Arbeitsbereich', items: [['overview', 'Übersicht', 'layout-dashboard'], ['inbox', 'Eingang', 'inbox', 'open'], ['documents', 'Dokumente', 'files'], ['review', 'Prüfen', 'list-checks', 'review'], ['duplicates', 'Duplikate', 'copy', 'dup']] },
  { h: 'Wissen', items: [['data', 'Datenansichten', 'table-2'], ['schemas', 'Schemas', 'blocks'], ['labels', 'Labels', 'tags']] },
  { h: 'System', items: [['connectors', 'Connectoren', 'plug'], ['settings', 'Einstellungen', 'settings']] },
];
function Sidebar() {
  const { S, A, route } = useApp();
  const counts = { open: S.open.length, review: S.open.filter((i) => i.field).length, dup: S.dupSets.length };
  const [wsOpen, setWsOpen] = useState(false);
  return html`<aside class=${'side' + (S.collapsed ? ' collapsed' : '')} aria-label="Hauptnavigation">
    <div class="ws" style=${{ position: 'relative' }}>
      <img class="logo logo-img" src=${BASE + 'favicon.svg'} alt="" aria-hidden="true" />
      <button class="ws-btn" aria-expanded=${wsOpen} onClick=${() => setWsOpen(!wsOpen)}><span><div class="ws-name">${S.user?.name || 'Docuvate'}</div><div class="ws-sub">${S.docs.length} ${S.docs.length === 1 ? 'Dokument' : 'Dokumente'}</div></span><${Icon} n="chevrons-up-down" s=${14} /></button>
      ${wsOpen && html`<div class="menu" style=${{ top: '44px', left: '8px', right: '8px' }} onMouseLeave=${() => setWsOpen(false)}>
        <button onClick=${() => { setWsOpen(false); nav('settings'); }}><${Icon} n="user" s=${14} />Konto und Sicherheit</button>
        <button onClick=${() => { setWsOpen(false); A.signOut(); }}><${Icon} n="log-out" s=${14} />Abmelden</button></div>`}
    </div>
    <div class="side-import"><button class="btn primary" style=${{ width: '100%', justifyContent: 'center' }} onClick=${() => A.setImportOpen(true)} title="Importieren (I)"><${Icon} n="upload" s=${15} /><span class="lbl">Importieren</span></button></div>
    <nav class="nav">
      ${NAV.map((g) => html`<${Fragment} key=${g.h}><div class="nav-h">${g.h}</div>
        ${g.items.map(([id, label, ic, c]) => html`<a key=${id} href=${'#' + id} class=${route[0] === id || (id === 'documents' && route[0] === 'doc') || (id === 'schemas' && route[0] === 'schema') ? 'on' : ''} title=${S.collapsed ? label : undefined}><${Icon} n=${ic} /><span class="lbl">${label}</span>${c && counts[c] ? html`<span class="cnt num">${counts[c]}</span>` : null}</a>`)}</${Fragment}>`)}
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
    <button class="search-trigger" onClick=${() => A.setPalette(true)}><${Icon} n="search" s=${15} /><span>Suchen, fragen, springen …</span><kbd>Ctrl K</kbd></button>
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
  const recent = [...docs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Übersicht' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>${S.open.length} Entscheidungen offen</h1><p>Docuvate hat ${docs.filter((d) => ['ready', 'published'].includes(d.state)).length} Dokumente vollständig strukturiert. Hier ist nur, was Sie brauchen.</p></div>
      <div class="act"><button class="btn" onClick=${() => nav('review')}><${Icon} n="list-checks" />Prüfen starten</button><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button></div></div>
    <div class="stats">
      <button class="stat" onClick=${() => nav('documents')}><div class="v num">${fmtNum(S.stats?.documentsTotal ?? S.docs.length, 0)}</div><div class="l">Dokumente im Bereich</div></button>
      <button class="stat" onClick=${() => nav('inbox')}><div class="v num" style=${{ color: 'var(--accent-h)' }}>${S.open.length}</div><div class="l">brauchen eine Entscheidung</div></button>
      <button class="stat" onClick=${() => nav('documents/processing')}><div class="v num">${n('processing') + n('queued')}</div><div class="l">werden gerade analysiert</div></button>
      <button class="stat" onClick=${() => nav('inbox/error')}><div class="v num" style=${{ color: n('failed') ? 'var(--err)' : undefined }}>${n('failed')}</div><div class="l">fehlgeschlagen</div></button>
    </div>
    <div class="ov">
      <section class="panel"><div class="panel-h"><${Icon} n="inbox" />Als Nächstes<span class="r"><a href="#inbox">Alle im Eingang</a></span></div>
        ${S.open.slice(0, 7).map((it) => html`<${TaskRow} key=${it.id} it=${it} />`)}</section>
      <div style=${{ display: 'grid', gap: '14px', alignContent: 'start' }}>
        <section class="panel"><div class="panel-h"><${Icon} n="loader" />Verarbeitung</div>
          ${docs.filter((d) => ['processing', 'queued', 'failed'].includes(d.state)).map((d) => html`<${JobRow} key=${d.id} d=${d} />`)}</section>
        <section class="panel"><div class="panel-h"><${Icon} n="history" />Zuletzt</div>
          ${recent.map((d) => html`<a key=${d.id} href=${'#doc/' + d.id} class="task" style=${{ textDecoration: 'none', color: 'inherit' }}><${Icon} n="file-text" c="var(--muted)" /><div><div class="tt" style=${{ fontWeight: 500 }}>${d.title}</div><div class="td">${d.from} · ${fmtDate(d.date)}</div></div><${Badge} state=${d.state} /></a>`)}</section>
      </div>
    </div>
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
  return html`<div class="job"><a href=${'#doc/' + d.id} style=${{ color: 'inherit', textDecoration: 'none', fontWeight: 500 }}>${d.title}</a>
    <span>${d.state === 'failed' ? html`<button class="btn sm" onClick=${() => A.retry(d.id)}>Erneut versuchen</button>` : html`<span class="muted">${d.state === 'queued' ? 'wartet' : STAGES[stage]}</span>`}</span>
    <div class="stages" aria-label=${'Stufe ' + (stage + 1) + ' von ' + STAGES.length}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${d.state === 'failed' && i === stage ? 'fail' : i < stage ? 'done' : i === stage && d.state === 'processing' ? 'run' : ''}></span>`)}</div></div>`;
}

/* ---------- inbox ---------- */
const KINDS = [['all', 'Alle'], ['uncertain', 'Unsichere Werte'], ['missing', 'Fehlende Pflichtangaben'], ['classify', 'Nicht klassifiziert'], ['duplicate', 'Duplikate'], ['error', 'Fehler'], ['publish', 'Zur Veröffentlichung']];
function Inbox({ sub }) {
  const { S } = useApp();
  const [kind, setKind] = useState(sub || 'all');
  const pub = S.docs.filter((d) => d.state === 'ready').map((d) => ({ id: d.id + ':pub', doc: d, kind: 'publish', title: 'Veröffentlichen', detail: `${d.title} · alle Pflichtfelder bestätigt`, icon: 'send', tone: 'info' }));
  const all = [...S.open, ...pub];
  const items = kind === 'all' ? all : all.filter((i) => i.kind === kind);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Eingang</h1><p>Jede Zeile ist eine Entscheidung. Erfolgreich verarbeitete Dokumente müssen Sie nicht öffnen.</p></div>
      <div class="act"><button class="btn primary" disabled=${!S.open.some((i) => i.field)} onClick=${() => nav('review')}><${Icon} n="play" />Unsichere Werte nacheinander prüfen</button></div></div>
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
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const ql = q.trim().toLowerCase();
  const cmds = [['Importieren', 'upload', () => A.setImportOpen(true)], ['Prüfen starten', 'list-checks', () => nav('review')], ['Neues Schema', 'blocks', () => nav('schemas/new')], ['Datenansicht Rechnungen', 'table-2', () => nav('data/invoices')], ['Thema wechseln', 'sun-moon', () => A.setTheme(S.theme === 'dark' ? 'light' : 'dark')], ['Einstellungen', 'settings', () => nav('settings')]];
  const res = [];
  if (!ql) cmds.forEach(([t, ic, run]) => res.push({ t, ic, run, why: 'Befehl' }));
  else {
    cmds.filter(([t]) => t.toLowerCase().includes(ql)).forEach(([t, ic, run]) => res.push({ t, ic, run, why: 'Befehl' }));
    for (const d of S.docs) {
      if (d.title.toLowerCase().includes(ql) || d.file.toLowerCase().includes(ql)) res.push({ t: d.title, ic: 'file-text', run: () => nav('doc/' + d.id), why: html`Name enthält <b>${q}</b>` });
      else if (d.from.toLowerCase().includes(ql)) res.push({ t: d.title, ic: 'file-text', run: () => nav('doc/' + d.id), why: html`Absender <b>${d.from}</b>` });
      for (const fl of d.fields) if (fl.value != null && String(fmtVal(fl)).toLowerCase().includes(ql)) res.push({ t: d.title, ic: 'text-cursor-input', run: () => nav('doc/' + d.id + '/' + fl.key), why: html`Feld ${fl.label} = <b>${fmtVal(fl)}</b> · Seite 1` });
      if (d.labels.some((l) => l.toLowerCase().includes(ql))) res.push({ t: d.title, ic: 'tag', run: () => nav('doc/' + d.id), why: html`Label <b>${d.labels.join(', ')}</b>` });
    }
  }
  const question = /\?$|^wie|^wann|^was|^welche/i.test(q.trim());
  const answer = question ? answerFor(ql, S.docs) : null;
  const shown = res.slice(0, 9);
  function onKey(e) {
    if (e.key === 'ArrowDown') { setI(Math.min(i + 1, shown.length - 1)); e.preventDefault(); }
    if (e.key === 'ArrowUp') { setI(Math.max(i - 1, 0)); e.preventDefault(); }
    if (e.key === 'Enter' && shown[i]) { shown[i].run(); A.setPalette(false); }
  }
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && A.setPalette(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Suche und Befehle">
    <div class="q"><${Icon} n="search" s=${18} /><input ref=${ref} value=${q} placeholder="Dokumente, Werte, Befehle – oder eine Frage mit „?“" onInput=${(e) => { setQ(e.target.value); setI(0); }} onKeyDown=${onKey} aria-label="Suchbegriff" /><kbd class="kbd">Esc</kbd></div>
    ${answer && html`<div class="answer">${answer}</div>`}
    <div class="res">${!shown.length && answer ? null : shown.length ? shown.map((r, k) => html`<button key=${k} class=${'pr' + (k === i ? ' on' : '')} onMouseEnter=${() => setI(k)} onClick=${() => { r.run(); A.setPalette(false); }}><${Icon} n=${r.ic} c="var(--muted)" /><span>${r.t}</span><span></span><span class="why">${r.why}</span></button>`) : html`<div class="empty" style=${{ padding: 24 }}><p>Keine Treffer für „${q}“. Versuchen Sie einen Absender, eine Rechnungsnummer oder einen Betrag.</p></div>`}</div>
    <div class="status" style=${{ borderTop: '1px solid var(--border-soft)' }}><span class="muted">↑↓ wählen · Enter öffnen · Fragen enden mit „?“</span><span class="r"><${Sim} t="Volltext + Felder simuliert" /></span></div>
  </div></div>`;
}
function answerFor(q, docs) {
  if (q.includes('strom') || q.includes('verbrauch')) {
    const d = docs.find((x) => x.id === 'd2'); const fl = d.fields.find((x) => x.key === 'usage');
    return html`<div style=${{ display: 'flex', gap: 8, alignItems: 'flex-start' }}><${Icon} n="quote" c="var(--accent-h)" /><div><div><b>3.412 kWh</b> im Zeitraum 01.11.2025 – 31.10.2026.</div><div class="muted" style=${{ fontSize: 12 }}>Beleg: „${d.title}“, Seite 2, Tabelle „Verbrauch“. Wert ist noch <b>unsicher (${pct(fl.conf)})</b> und nicht bestätigt.</div><div style=${{ marginTop: 6, display: 'flex', gap: 6 }}><button class="btn sm" onClick=${() => nav('doc/d2/usage')}>Quelle öffnen</button><${Sim} /></div></div></div>`;
  }
  return html`<div style=${{ display: 'flex', gap: 8 }}><${Icon} n="circle-slash" c="var(--muted)" /><div><b>Keine belastbare Antwort.</b><div class="muted" style=${{ fontSize: 12 }}>Kein bestätigter oder erkannter Wert beantwortet diese Frage. Docuvate rät nicht. Die Treffer unten enthalten passende Begriffe.</div></div></div>`;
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
      <p class="muted" style=${{ fontSize: 12 }}>Labels und Schema schlägt Docuvate nach der Analyse vor. Laufende Quellen richten Sie unter <a href="#connectors" onClick=${() => A.setImportOpen(false)}>Connectoren</a> ein.</p>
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
    if (k === 'title') return html`<a href=${'#doc/' + d.id} style=${{ color: 'var(--text)', fontWeight: 550, textDecoration: 'none' }} onClick=${(e) => e.stopPropagation()}>${d.title}</a>`;
    if (k === 'schema') return d.schema ? SCHEMAS.find((s) => s.id === d.schema)?.name ?? '—' : html`<span class="muted">—</span>`;
    if (k === 'labels') return d.labels.map((l) => html`<span key=${l} class="chip" style=${{ marginRight: 4 }}>${l}</span>`);
    if (k === 'date') return html`<span class="num">${fmtDate(d.date)}</span>`;
    if (k === 'state') return html`<${Badge} state=${d.state} />`;
    if (k === 'total') { const fl = d.fields.find((x) => x.cur); return fl ? html`<span class="num">${fmtMoney(fl.value, fl.cur)}</span>` : html`<span class="muted">—</span>`; }
    return d[k];
  };
  const folderName = [...FOLDERS, ...FOLDERS.flatMap((x) => x.children || []), ...SMART, { id: 'processing', name: 'In Verarbeitung' }].find((x) => x.id === folder)?.name;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Dokumente', href: '#documents' }, { t: folderName }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="lib">
    ${tree ? html`<aside class="tree" aria-label="Ordner">
      ${FOLDERS.map((fo) => html`<${Fragment} key=${fo.id}><button class=${'node' + (folder === fo.id ? ' on' : '')} onClick=${() => setFolder(fo.id)}><${Icon} n=${fo.icon} s=${15} />${fo.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, fo.id)).length}</span></button>
        ${(fo.children || []).map((c) => html`<button key=${c.id} class=${'node' + (folder === c.id ? ' on' : '')} style=${{ paddingLeft: 30 }} onClick=${() => setFolder(c.id)}>${c.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, c.id)).length}</span></button>`)}</${Fragment}>`)}
      ${newFolder === null ? html`<button class="node" style=${{ color: 'var(--muted)' }} onClick=${() => setNewFolder('')}><${Icon} n="folder-plus" s=${15} />Neuer Ordner</button>`
        : html`<form style=${{ padding: '2px 6px' }} onSubmit=${async (e) => { e.preventDefault(); const n = newFolder.trim(); if (n) { const id = await A.createFolder(n, folder === 'all' || folder === 'processing' ? null : folder); if (id) setFolder(id); } setNewFolder(null); }}><input class="input" autoFocus aria-label="Name des neuen Ordners" placeholder="Ordnername, Enter" value=${newFolder} onInput=${(e) => setNewFolder(e.target.value)} onBlur=${() => !newFolder.trim() && setNewFolder(null)} onKeyDown=${(e) => e.key === 'Escape' && setNewFolder(null)} /></form>`}
      ${SMART.length ? html`<div class="section-t" style=${{ padding: '0 8px' }}>Intelligente Ordner</div>` : null}
      ${SMART.map((s) => html`<button key=${s.id} class=${'node' + (folder === s.id ? ' on' : '')} onClick=${() => setFolder(s.id)}><${Icon} n=${s.icon} s=${15} />${s.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, s.id)).length}</span></button>`)}
      <div class="section-t" style=${{ padding: '0 8px' }}>Gespeicherte Ansichten</div>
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
        <div class="seg" role="group" aria-label="Ansicht">${[['list', 'list', 'Liste'], ['gallery', 'layout-grid', 'Galerie'], ['focus', 'panel-right', 'Vorschau']].map(([id, ic, l]) => html`<button key=${id} class=${view === id ? 'on' : ''} aria-pressed=${view === id} onClick=${() => setView(id)} title=${l}><${Icon} n=${ic} s=${14} /></button>`)}</div>
        <div style=${{ position: 'relative' }}><button class="icon-btn" aria-label="Spalten" aria-expanded=${colMenu} onClick=${() => setColMenu(!colMenu)}><${Icon} n="columns-3" /></button>
          ${colMenu && html`<div class="menu" style=${{ right: 0, top: 32 }}>${COLS.map(([k, l]) => html`<button key=${k} onClick=${() => setCols(cols.includes(k) ? cols.filter((x) => x !== k) : [...cols, k])} disabled=${k === 'title'}><${Icon} n=${cols.includes(k) ? 'square-check' : 'square'} s=${14} />${l}</button>`)}</div>`}</div>
        <button class="btn" onClick=${() => exportDocs(docs)}><${Icon} n="download" />Export</button>
      </div>
      ${filters.length ? html`<div class="filterbar">${filters.map((x) => html`<span key=${x.id} class="chip on">${x.l}<button aria-label="Filter entfernen" style=${{ border: 0, background: 'none', color: 'inherit', padding: 0, display: 'inline-flex' }} onClick=${() => setFilters(filters.filter((y) => y !== x))}><${Icon} n="x" s=${12} /></button></span>`)}<button class="btn sm ghost" onClick=${() => setFilters([])}>Zurücksetzen</button><button class="btn sm ghost" onClick=${() => A.toast('Ansicht gespeichert.')}><${Icon} n="bookmark-plus" s=${14} />Als Ansicht speichern</button></div>` : null}
      ${sel.length ? html`<div class="batch"><b class="num">${sel.length} ausgewählt</b><select class="input" style=${{ width: 150, height: 28 }} aria-label="Label vergeben" value="" onChange=${async (e) => { const n = e.target.value; if (!n) return; for (const id of sel) { const d = S.docs.find((x) => x.id === id); if (d && !d.labels.includes(n)) await A.setLabels(id, [...d.labels, n]); } A.toast(`Label „${n}“ vergeben.`); }}><option value="">Label vergeben …</option>${LABELS.map((n) => html`<option key=${n} value=${n}>${n}</option>`)}</select><select class="input" style=${{ width: 160, height: 28 }} aria-label="Verschieben" value="" onChange=${async (e) => { const f = e.target.value; if (!f) return; await A.moveDocs(sel, f); setSel([]); }}><option value="">Verschieben nach …</option>${FOLDERS.map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select><button class="btn sm" onClick=${() => { sel.forEach((id) => A.retry(id)); setSel([]); }}><${Icon} n="refresh-cw" s=${14} />Neu analysieren</button><button class="btn sm" onClick=${() => exportDocs(S.docs.filter((d) => sel.includes(d.id)))}><${Icon} n="download" s=${14} />Export</button><button class="btn sm ghost" style=${{ marginLeft: 'auto' }} onClick=${() => setSel([])}>Auswahl aufheben</button></div>` : null}
      <div class="libbody">
        ${docs.length === 0 ? html`<div class="empty"><div class="ico"><${Icon} n=${q || filters.length ? 'search-x' : 'folder-open'} s=${22} /></div>${q || filters.length ? html`<h3>Keine Treffer</h3><p>Kein Dokument in „${folderName}“ passt zu Suche und Filtern.</p><button class="btn" onClick=${() => { setQ(''); setFilters([]); }}>Suche und Filter zurücksetzen</button>` : html`<h3>Dieser Ordner ist leer</h3><p>Ziehen Sie Dateien hierher oder verschieben Sie Dokumente aus der Bibliothek.</p><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />In diesen Ordner importieren</button>`}</div>`
        : view === 'gallery' ? html`<div class="gal">${docs.map((d) => html`<button key=${d.id} class=${'card' + (sel.includes(d.id) ? ' sel' : '')} onClick=${(e) => (e.ctrlKey || e.metaKey ? toggleSel(d.id) : setFocus(d.id))} onDblClick=${() => nav('doc/' + d.id)}><div class="thumb"><i class="h"></i><i></i><i style=${{ width: '80%' }}></i><i></i><i style=${{ width: '60%' }}></i></div><div style=${{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${d.title}</div><${Badge} state=${d.state} /></button>`)}</div>`
        : html`<table class="grid"><thead><tr><th style=${{ width: 32 }}><input type="checkbox" class="cb" aria-label="Alle auswählen" checked=${allOn} onChange=${() => setSel(allOn ? [] : docs.map((d) => d.id))} /></th>${COLS.filter(([k]) => cols.includes(k)).map(([k, l]) => html`<th key=${k} class=${k === 'total' ? 'r' : ''}><button style=${{ border: 0, background: 'none', padding: 0, font: 'inherit', color: 'inherit', display: 'inline-flex', gap: 4, alignItems: 'center' }} onClick=${() => setSort([k, sort[0] === k ? -sort[1] : 1])}>${l}${sort[0] === k && html`<${Icon} n=${sort[1] > 0 ? 'arrow-up' : 'arrow-down'} s=${12} />`}</button></th>`)}</tr></thead>
          <tbody>${docs.map((d) => html`<tr key=${d.id} class=${sel.includes(d.id) || focus === d.id ? 'sel' : ''} onClick=${() => setFocus(d.id)} onDblClick=${() => nav('doc/' + d.id)} style=${{ cursor: 'default' }}><td onClick=${(e) => e.stopPropagation()}><input type="checkbox" class="cb" aria-label=${'Auswählen: ' + d.title} checked=${sel.includes(d.id)} onChange=${() => toggleSel(d.id)} /></td>${COLS.filter(([k]) => cols.includes(k)).map(([k]) => html`<td key=${k} class=${k === 'total' ? 'r' : ''}>${cell(d, k)}</td>`)}</tr>`)}</tbody></table>`}
      </div>
    </div>
    ${(view === 'focus' || focused) && focused ? html`<${DocInspector} d=${focused} onClose=${() => setFocus(null)} />` : html`<span></span>`}
  </div></div></${Fragment}>`;
}
function DocInspector({ d, onClose }) {
  return html`<aside class="insp" aria-label="Dokument">
    <div style=${{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}><b style=${{ flex: 1, fontSize: 14 }}>${d.title}</b><button class="icon-btn" onClick=${onClose} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div class="thumb" style=${{ marginBottom: 12, maxHeight: 220, aspectRatio: 'auto', height: 180 }}><i class="h"></i><i></i><i style=${{ width: '70%' }}></i><i></i><i></i><i style=${{ width: '40%' }}></i></div>
    <div style=${{ display: 'flex', gap: 6, marginBottom: 12 }}><a class="btn primary" href=${'#doc/' + d.id}><${Icon} n="square-pen" />Öffnen</a><${Badge} state=${d.state} /></div>
    <dl class="kv"><dt>Absender</dt><dd>${d.from}</dd><dt>Schema</dt><dd>${d.schema ? SCHEMAS.find((s) => s.id === d.schema).name : '—'}</dd><dt>Datum</dt><dd>${fmtDate(d.date)}</dd><dt>Datei</dt><dd class="muted" style=${{ overflowWrap: 'anywhere' }}>${d.file} · ${d.pages} S. · ${d.size}</dd></dl>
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
  if (!item) return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Prüfen' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="check-check" s=${22} /></div><h3>Alles geprüft</h3><p>Es gibt keine unsicheren oder fehlenden Werte.</p><button class="btn" onClick=${() => nav('inbox')}>Zum Eingang</button></div></div></${Fragment}>`;
  const reason = fl.st === 'missing' ? 'Pflichtfeld laut Schema, im Dokument nicht gefunden.' : fl.alt ? `Zwei plausible Kandidaten; der zweite liegt ${pct(fl.alt[0].c)} dahinter.` : `Konfidenz ${pct(fl.conf)} liegt unter der Schwelle des Schemas (85 %).`;
  const schemaField = SCHEMAS.find((s) => s.id === doc.schema)?.fields.find((x) => x.id === fl.key);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Prüfen', href: '#review' }, { t: `${left} offen` }]} />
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
        <a class="btn ghost" href=${'#doc/' + doc.id + '/' + fl.key}><${Icon} n="square-pen" />Im Editor öffnen</a>
      </div>
      <div class="muted" style=${{ fontSize: 12, display: 'flex', justifyContent: 'space-between' }}><span>J/K oder ↑↓: vorheriger/nächster</span><span class="num">${idx + 1} / ${queue.length}</span></div>
      ${(() => { const safe = S.docs.flatMap((d) => d.fields.filter((x) => x.st === 'extracted' && x.conf >= 0.9).map((x) => [d.id, x.key])); return safe.length ? html`<div class="panel" style=${{ padding: 10 }}><div style=${{ fontWeight: 600 }}>${safe.length} Werte über 90 % Konfidenz</div><div class="muted" style=${{ fontSize: 12, margin: '2px 0 8px' }}>Die Schwelle ist je Feld im Schema kalibriert. Nur diese dürfen gesammelt bestätigt werden.</div><button class="btn sm" onClick=${() => A.confirmSafe(safe)}><${Icon} n="check-check" s=${14} />Gesammelt bestätigen</button></div>` : null; })()}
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
    ${src.img ? html`<img class="pg-img" src=${src.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<div class="pg-wait">${src.status === 'error' ? 'Original konnte nicht geladen werden.' : 'Seite wird geladen …'}</div>`}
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
      <div style=${{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(set.documents.length, 3)}, 1fr)`, gap: 1, background: 'var(--border-soft)' }}>${set.documents.map((m) => { const d = S.docs.find((x) => x.id === m.documentId); return html`<div key=${m.documentId} style=${{ background: 'var(--surface)', padding: 12 }}><a href=${'#doc/' + m.documentId} style=${{ fontWeight: 600, color: 'var(--text)' }}>${m.title || m.filename}</a><div class="muted">${m.filename}</div><div class="muted num" style=${{ fontSize: 12 }}>Importiert ${fmtDate(m.createdAt.slice(0, 10))}${d?.size ? ' · ' + d.size : ''}</div></div>`; })}</div>
      <div style=${{ display: 'flex', gap: 6, padding: 10 }}><button class="btn primary" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'archive')}>Neuestes behalten, andere archivieren</button><button class="btn" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'dismiss')}>Kein Duplikat</button></div></section>`)
    : html`<div class="empty"><div class="ico"><${Icon} n="copy-check" s=${22} /></div><h3>Keine offenen Duplikate</h3><p>Neue Verdachtsfälle erscheinen hier und im Eingang.</p></div>`}
  </div></div></${Fragment}>`;
}

function LabelsScreen() {
  const { S, A } = useApp();
  const [name, setName] = useState(null);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Labels' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Labels</h1><p>Labels ordnen Dokumente und können Schemas zuweisen. Vorschläge lernt Docuvate aus Ihren Bestätigungen.</p></div><div class="act">${name === null ? html`<button class="btn" onClick=${() => setName('')}><${Icon} n="plus" />Label</button>` : html`<form style=${{ display: 'flex', gap: 6 }} onSubmit=${async (e) => { e.preventDefault(); if (name.trim()) await A.createLabel(name.trim()); setName(null); }}><input class="input" autoFocus aria-label="Name des neuen Labels" placeholder="Name" value=${name} onInput=${(e) => setName(e.target.value)} onKeyDown=${(e) => e.key === 'Escape' && setName(null)} /><button class="btn primary">Anlegen</button></form>`}</div></div>
    ${LABELS.length ? html`<section class="panel"><table class="grid"><thead><tr><th>Label</th><th class="r">Dokumente</th><th>Weist Schema zu</th></tr></thead><tbody>
      ${LABELS.map((l) => { const sch = S.schemas.find((x) => x.assign.labels.includes(l)); return html`<tr key=${l}><td><span class="chip">${l}</span></td><td class="r num">${S.docs.filter((d) => d.labels.includes(l)).length}</td><td>${sch ? html`<a href=${'#schema/' + sch.id}>${sch.name}</a>` : html`<span class="muted">—</span>`}</td></tr>`; })}
    </tbody></table></section>` : html`<div class="empty"><div class="ico"><${Icon} n="tags" s=${22} /></div><h3>Noch keine Labels</h3><p>Legen Sie ein Label an oder bestätigen Sie Vorschläge im Eingang.</p></div>`}</div></div></${Fragment}>`;
}

/* ---------- document editor ---------- */
const PW = 600;
const TYPE_COLOR = { field: 'var(--a-field)', table: 'var(--a-table)', image: 'var(--a-image)', heading: 'var(--a-heading)', text: 'var(--a-text)' };
const TYPE_NAME = { field: 'Feld', table: 'Tabelle', image: 'Bild', heading: 'Überschrift', text: 'Textblock' };
const tw = (s, size = 12) => Math.min(0.5, String(s).length * size * 0.001 + 0.012);

/* The real original and its structure: pages rendered from the stored file, objects from the
 * layout IR plus located field values. One geometry (page-relative 0..1) for render, hit test and
 * editing. */
function useDocumentSource(doc, page) {
  const [src, setSrc] = useState({ status: 'loading', count: doc.pages || 1, ir: null, objs: [] });
  const [img, setImg] = useState(null);
  const pagesRef = useRef(null);
  useEffect(() => {
    let alive = true;
    pagesRef.current = null;
    setSrc((s) => ({ ...s, status: 'loading' }));
    Promise.all([loadPages(doc), loadLayout(doc.id)])
      .then(([pages, ir]) => { if (!alive) return; pagesRef.current = pages; setSrc({ status: 'ready', count: pages.count, ir, objs: buildObjects(ir, doc) }); })
      .catch(() => alive && setSrc((s) => ({ ...s, status: 'error' })));
    return () => { alive = false; };
  }, [doc.id]);
  useEffect(() => {
    let alive = true;
    const pages = pagesRef.current;
    if (!pages) return undefined;
    pages.page(page).then((p) => alive && setImg(p)).catch(() => alive && setImg(null));
    return () => { alive = false; };
  }, [src.status, page, doc.id]);
  return { ...src, img };
}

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
  const [saving, setSaving] = useState(0);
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
  const selObj = objs.find((o) => o.id === sel);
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
      else if (k === 'b') setTool('draw');
      else if (k === 'h') setTool('pan');
      else if (k === '[') setLeftOpen((x) => !x);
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
      if (r?.region) { const next = { ...regionToObject(r.region, labelOf), id: t.id }; setManual((ms) => ms.map((m) => (m.id === t.id ? next : m))); A.toast('Zeilen und Spalten aus dem Text im Bereich vorgeschlagen. Sie bleiben bearbeitbar.'); }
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
  const G = ({ cap, children }) => html`<div class="grp"><div class="items">${children}</div><div class="cap">${cap}</div></div>`;
  const tools = html`<${G} cap="Werkzeug"><${RB} ic="mouse-pointer-2" l="Auswahl" k="V" on=${tool === 'select'} run=${() => setTool('select')} /><${RB} ic="hand" l="Verschieben" k="H" on=${tool === 'pan'} run=${() => setTool('pan')} /><${RB} ic="square-dashed" l="Bereich" k="B" on=${tool === 'draw'} run=${() => setTool('draw')} /></${G}>`;
  const history = html`<${G} cap="Verlauf"><div class="rcol"><${RS} ic="undo-2" l="Rückgängig" dis=${!hist.past.length} why="Nichts rückgängig zu machen" run=${undo} /><${RS} ic="redo-2" l="Wiederholen" dis=${!hist.future.length} why="Nichts zu wiederholen" run=${redo} /></div></${G}>`;
  const drawAs = html`<${G} cap="Neuer Bereich als"><div class="seg">${['heading', 'text', 'field', 'table', 'image'].map((t) => html`<button key=${t} class=${drawType === t ? 'on' : ''} onClick=${() => { setDrawType(t); setTool('draw'); }}><span class="state-dot" style=${{ background: TYPE_COLOR[t] }}></span>${TYPE_NAME[t]}</button>`)}</div></${G}>`;
  const isTable = selObj?.type === 'table';
  const fieldOpen = field && !['confirmed', 'corrected'].includes(field.st);
  const bands = {
    home: html`${history}${tools}<${G} cap="Anzeigen"><${RB} ic=${showAnn ? 'eye' : 'eye-off'} l="Markierungen" on=${showAnn} run=${() => setShowAnn(!showAnn)} /></${G}>
      <${G} cap="Dokument"><${RB} ic="refresh-cw" l="Neu analysieren" dis=${busy} why="Eine Analyse läuft bereits. Sie wird nicht doppelt gestartet." run=${() => A.retry(doc.id)} /><${RB} ic="send" l="Veröffentlichen" dis=${doc.state !== 'ready'} why=${doc.state === 'published' ? 'Bereits veröffentlicht; neue Korrekturen erzeugen eine neue Revision.' : 'Erst alle Pflichtfelder bestätigen.'} run=${() => A.publish(doc.id)} /><${RB} ic="download" l="Exportieren" run=${exportJson} /></${G}>`,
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
  const openN = doc.fields.filter((x) => x.st === 'missing' || (x.st === 'extracted' && x.conf < 0.85)).length;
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
      <a class="icon-btn" href="#documents" aria-label="Zur Bibliothek"><${Icon} n="arrow-left" /></a>
      <h2>${doc.title}</h2><${Badge} state=${doc.state} />
      ${doc.state === 'published' && hist.past.length ? html`<span class="badge b-warn" title="Neuere Korrekturen sind noch nicht veröffentlicht">Unveröffentlichte Änderungen</span>` : null}
      <span class="muted" style=${{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${doc.from} · ${doc.schema && SCHEMAS.find((s) => s.id === doc.schema) ? SCHEMAS.find((s) => s.id === doc.schema).name + ' v' + SCHEMAS.find((s) => s.id === doc.schema).version : 'kein Schema'}</span>
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
        <a class="btn sm" href="#review"><${Icon} n="list-checks" s=${14} />Prüfen</a>
      </span>
    </div>
    <div class=${'ribbon' + (ribbonOpen ? '' : ' collapsed')}>
      <div class="rtabs" role="tablist" aria-label="Werkzeugleiste">
        ${TABS.map(([id, l, n]) => html`<button key=${id} role="tab" aria-selected=${tab === id} class=${'rtab' + (tab === id ? ' on' : '')} onClick=${() => { setTab(id); if (!ribbonOpen) setRibbonOpen(true); }}>${l}${n ? html`<span class="n num">${n}</span>` : null}</button>`)}
        <span class="r">
          <button class="icon-btn" aria-pressed=${leftOpen} onClick=${() => setLeftOpen(!leftOpen)} aria-label="Strukturbereich ein/aus" title="Struktur ( [ )"><${Icon} n="panel-left" /></button>
          <button class="icon-btn" aria-pressed=${rightOpen} onClick=${() => setRightOpen(!rightOpen)} aria-label="Inspektor ein/aus" title="Inspektor ( ] )"><${Icon} n="panel-right" /></button>
          <button class="icon-btn" onClick=${() => setRibbonOpen(!ribbonOpen)} aria-label=${ribbonOpen ? 'Ribbon einklappen' : 'Ribbon ausklappen'} title="Ribbon ein/aus"><${Icon} n=${ribbonOpen ? 'chevron-up' : 'chevron-down'} /></button>
        </span>
      </div>
      <div class="band" role="tabpanel">${bands[tab]}</div>
    </div>
    ${doc.state !== 'ready' && doc.state !== 'published' && doc.state !== 'review' ? html`<div class="proc" role="status">
      <span class="stages" style=${{ width: 220, flex: 'none' }}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${doc.state === 'failed' && i === procIdx ? 'fail' : i < procIdx ? 'done' : i === procIdx && doc.state === 'processing' ? 'run' : ''}></span>`)}</span>
      <span>${doc.state === 'failed' ? doc.note : doc.state === 'partial' ? doc.note || 'Text und Layout fertig; Felder nur teilweise.' : doc.state === 'processing' ? `Analyse läuft: ${STAGES[procIdx]}. Sie können weiterarbeiten; manuelle Bereiche bleiben erhalten.` : 'Wartet auf einen freien Analyse-Platz.'}</span>
      ${doc.state === 'failed' ? html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => A.retry(doc.id)}>Erneut versuchen</button>` : null}
      ${doc.state === 'partial' ? html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => { setTab('structure'); setTool('draw'); }}>Manuell strukturieren</button>` : null}</div>` : null}
    <div class="edbody">
      ${leftOpen ? html`<aside class="pane l" style=${{ width: lw }} aria-label="Struktur">
        <div class="ptabs">${[['pages', 'Seiten'], ['outline', 'Gliederung'], ['fields', 'Felder']].map(([id, l]) => html`<button key=${id} class=${'chip' + (leftTab === id ? ' on' : '')} onClick=${() => setLeftTab(id)}>${l}</button>`)}</div>
        ${leftTab === 'pages' ? html`<div style=${{ padding: 10, display: 'grid', gap: 10 }}>${Array.from({ length: source.count }, (_, i) => html`<button key=${i} class=${'card' + (pg === i + 1 ? ' on' : '')} aria-current=${pg === i + 1 ? 'page' : undefined} style=${{ padding: 6, outline: pg === i + 1 ? '2px solid var(--accent)' : undefined }} onClick=${() => { setPg(i + 1); setSel(null); }}><div class="thumb" style=${{ aspectRatio: '1/1.41' }}><i class="h"></i><i></i><i></i><i style=${{ width: '60%' }}></i></div><span class="muted num" style=${{ textAlign: 'center' }}>Seite ${i + 1}</span></button>`)}</div>`
        : leftTab === 'fields' ? html`<div class="outline" style=${{ padding: 6 }}>${doc.fields.length ? doc.fields.map((fl) => html`<button key=${fl.key} class=${sel === 'f-' + fl.key ? 'on' : ''} onClick=${() => { setSel('f-' + fl.key); setTab('fields'); }}><${ValState} st=${fl.st} conf=${fl.conf} /><span style=${{ flex: 1 }}>${fl.label}</span><span class="muted num" style=${{ fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 }}>${fmtVal(fl)}</span></button>`) : html`<div class="empty" style=${{ padding: 20 }}><p>Keine Felder. Ordnen Sie ein Schema zu oder markieren Sie ein Feld.</p><button class="btn sm" onClick=${() => { setDrawType('field'); setTool('draw'); }}>Feld markieren</button></div>`}</div>`
        : html`<div class="outline" style=${{ padding: 6 }}>
            ${['heading', 'text', 'table', 'image', 'field'].map((t) => { const list = objs.filter((o) => o.type === t); return html`<${Fragment} key=${t}><div class="section-t" style=${{ padding: '0 10px', display: 'flex', alignItems: 'center' }}>${TYPE_NAME[t]}${t === 'table' ? 'n' : t === 'heading' ? 'en' : t === 'image' ? 'er' : t === 'text' ? 'e' : 'er'}<button class="icon-btn" style=${{ marginLeft: 'auto', width: 22, height: 22 }} aria-label=${TYPE_NAME[t] + ' anlegen'} title=${TYPE_NAME[t] + ' zeichnen'} onClick=${() => { setDrawType(t); setTool('draw'); }}><${Icon} n="plus" s=${13} /></button></div>
              ${list.length ? list.map((o) => html`<button key=${o.id} class=${sel === o.id ? 'on' : ''} onClick=${() => { setSel(o.id); setCell(null); }} style=${{ paddingLeft: o.level === 2 ? 22 : 10 }}><span class="sw" style=${{ background: TYPE_COLOR[o.type] }}></span><span style=${{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${o.label}</span>${o.manual ? html`<span class="muted" style=${{ marginLeft: 'auto', fontSize: 11 }}>manuell</span>` : null}</button>`) : html`<div class="muted" style=${{ padding: '2px 10px', fontSize: 12 }}>Keine</div>`}</${Fragment}>`; })}</div>`}
      </aside><div class="resizer" role="separator" aria-orientation="vertical" aria-label="Struktur-Breite" onMouseDown=${(e) => dragPane('l', e)}></div>` : null}
      <div class="viewer" ref=${viewerRef} style=${{ cursor: tool === 'draw' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default' }}>
        ${rep === 'text' ? html`<div class="sheet" style=${{ width: PW * scale, padding: 40 * scale, fontSize: 13 * scale, fontFamily: 'Inter, sans-serif', minHeight: PH * scale }}>${base.items.map((it, i) => html`<p key=${i} style=${{ margin: '0 0 6px', fontWeight: it.bold ? 700 : 400 }}>${it.txt}</p>`)}</div>`
        : html`<div class="sheet" ref=${sheetRef} style=${{ width: PW * scale, height: PH * scale }} onMouseDown=${onDown}>
          ${source.img ? html`<img class="pg-img" src=${source.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<div class="pg-wait">${source.status === 'error' ? 'Original konnte nicht geladen werden.' : 'Seite wird geladen …'}</div>`}
          ${showAnn && objs.map((o) => { const fl = o.type === 'field' ? doc.fields.find((x) => x.key === o.key) : null; const st = fl ? fl.st : o.proposal ? 'suggested' : 'ok'; const color = TYPE_COLOR[o.type];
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
      ${rightOpen ? html`<div class="resizer" role="separator" aria-orientation="vertical" aria-label="Inspektor-Breite" onMouseDown=${(e) => dragPane('r', e)}></div><aside class="pane r" style=${{ width: rw }} aria-label="Inspektor"><${Inspector} doc=${doc} o=${selObj} field=${field} cell=${cell} onChange=${(patch) => { const o = selObj; if (o.pending) { const next = { ...o, ...patch, pending: false }; setManual((ms) => ms.filter((m) => m.id !== o.id)); commit('Feld markieren', () => persist({ ...next, regionId: undefined }), () => unpersist(current(next.id))); } else { const m = adopt(o); if (!o.manual) { setSel(m.id); commit('Ändern', () => persist({ ...m, ...patch, regionId: undefined }), () => unpersist(current(m.id))); } else change('Ändern', o, { ...o, ...patch }); } }}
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
      <span class="r muted">${tool === 'draw' ? `Ziehen Sie einen Bereich: ${TYPE_NAME[drawType]} · Esc beendet` : tool === 'pan' ? 'Verschieben · V für Auswahl' : selObj ? TYPE_NAME[selObj.type] + ' ausgewählt' : 'V Auswahl · B Bereich · [ ] Bereiche'}</span>
    </footer>
  </div></${Fragment}>`;
}

function Inspector({ doc, o, field, cell, onChange, onCell, onDelete }) {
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
      <dt>Schema</dt><dd>${schema ? html`<a href=${'#schema/' + schema.id}>${schema.name}</a>${schema.assign.labels.length ? html` <span class="muted" style=${{ fontSize: 12 }}>über Label „${schema.assign.labels[0]}“</span>` : null}` : html`<select class="input" onChange=${(e) => e.target.value && A.setSchema(doc.id, e.target.value)}><option value="">Schema zuordnen …</option>${SCHEMAS.filter((x) => x.active).map((x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}</select>`}</dd></dl>
    <div class="section-t">Revisionen</div>
    ${schema ? html`<a class="btn sm" href=${'#data/' + schema.id}>Daten und Revisionen ansehen</a>` : html`<p class="muted" style=${{ fontSize: 12 }}>Revisionen gibt es für Dokumente mit Schema.</p>`}
    <p class="muted" style=${{ fontSize: 12, marginTop: 14 }}>Wählen Sie ein Objekt im Dokument, um seine Eigenschaften zu sehen.</p></div>`;
  const head = html`<div class="pane-h"><span class="state-dot" style=${{ background: TYPE_COLOR[o.type], borderRadius: 2 }}></span>${TYPE_NAME[o.type]}<span class="r muted" style=${{ fontWeight: 400, fontSize: 12 }}>${o.pending ? 'noch nicht gespeichert' : o.manual ? 'manuell' : 'erkannt'}</span></div>`;
  const geom = html`<div class="section-t">Geometrie</div><dl class="kv num"><dt>Seite</dt><dd>${o.page}</dd><dt>Position</dt><dd>x ${pct(o.x)} · y ${pct(o.y)}</dd><dt>Größe</dt><dd>${pct(o.w)} × ${pct(o.h)}</dd></dl>${o.manual ? html`<div style=${{ display: 'flex', gap: 6, marginTop: 8 }}><button class="btn sm danger" onClick=${onDelete}><${Icon} n="trash-2" s=${14} />Löschen</button></div>` : null}`;
  if (o.type === 'field') {
    if (!field) return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label for="insp-fieldkey">Feld</label><select id="insp-fieldkey" class="input" value="" onChange=${(e) => e.target.value && onChange({ key: e.target.value, apiKey: undefined, label: schema?.fields.find((x) => x.key === e.target.value)?.name })}><option value="">Feld wählen …</option>${(schema?.fields || []).map((x) => html`<option key=${x.key} value=${x.key}>${x.name}</option>`)}</select></div>
      ${schema ? html`<p class="muted" style=${{ fontSize: 12 }}>Der Text im Bereich wird zum Wert des Feldes; die Markierung lernt Docuvate als Beispiel.</p>` : html`<p class="muted" style=${{ fontSize: 12 }}>Ordnen Sie zuerst ein Schema zu.</p>`}${geom}</div>`;
    const done = ['confirmed', 'corrected'].includes(field.st);
    return html`${head}<div style=${{ padding: 12, display: 'grid', gap: 10 }}>
      <div><div class="muted" style=${{ fontSize: 12 }}>${field.label}</div><div style=${{ display: 'flex', alignItems: 'center', gap: 6 }}><${ValState} st=${field.st} conf=${field.conf} /><b>${{ confirmed: 'Bestätigt', corrected: 'Manuell korrigiert', missing: 'Nicht gefunden', rejected: 'Verworfen', extracted: field.conf >= 0.85 ? 'Erkannt' : 'Unsicher' }[field.st]}</b>${field.st === 'extracted' ? html`<span class=${'badge ' + confTone(field.conf)}>${pct(field.conf)}</span>` : null}</div></div>
      <form onSubmit=${(e) => { e.preventDefault(); A.decide(doc.id, field.key, 'correct', field.cur || field.unit ? Number(String(val).replace(/\./g, '').replace(',', '.')) || val : val); }}><label class="muted" style=${{ fontSize: 12 }} for="insp-value">Wert</label><div style=${{ display: 'flex', gap: 6, marginTop: 3 }}><input id="insp-value" class="input" value=${val ?? ''} onInput=${(e) => setVal(e.target.value)} /><button class="btn" type="submit">Speichern</button></div>
        ${field.st === 'corrected' ? html`<div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>Erkannt war: ${fmtVal({ ...field, value: field.orig ?? field.value })} · Ihre Korrektur gilt.</div>` : null}</form>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><button class="btn primary sm" disabled=${done || field.value == null} onClick=${() => A.decide(doc.id, field.key, 'confirm')}><${Icon} n="check" s=${14} />Bestätigen</button><button class="btn sm" disabled=${done} onClick=${() => A.decide(doc.id, field.key, 'reject')}>Verwerfen</button><button class="btn sm" onClick=${() => A.decide(doc.id, field.key, 'absent')}>Nicht vorhanden</button>${done ? html`<button class="btn sm ghost" onClick=${() => A.decide(doc.id, field.key, 'reopen')}>Wieder öffnen</button>` : null}</div>
      ${field.alt ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Kandidaten</div>${[{ v: field.value, why: 'aktueller Vorschlag', c: field.conf }, ...field.alt].map((a) => html`<button key=${a.v} class="cand" style=${{ marginBottom: 4 }} onClick=${() => A.decide(doc.id, field.key, 'correct', a.v)}><b class="num">${fmtVal({ ...field, value: a.v })}</b><span class="muted" style=${{ fontSize: 12 }}>${a.why}</span><span class="c num">${pct(a.c)}</span></button>`)}</div>` : null}
      <div><div class="section-t" style=${{ marginTop: 0 }}>Beleg</div><div class="crop">${field.value == null ? html`<span style=${{ color: 'var(--page-muted)' }}>Keine Fundstelle. Markieren Sie die Stelle mit „Neu markieren“.</span>` : html`<mark>${field.raw ?? fmtVal(field)}</mark>`}</div><div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>Seite ${o.page} · Extraktion ${field.st === 'missing' ? '—' : pct(field.conf)}</div></div>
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
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Schemas</h1><p>Ein Schema beschreibt, was Docuvate über eine Dokumentart verstehen soll: Felder, Tabellen, Regeln und Belege.</p></div>
      <div class="act"><button class="btn" onClick=${() => A.toast('Schema-Datei importiert: „Lieferschein.dvschema.json“ (Prototyp).')}><${Icon} n="file-input" />Importieren</button><button class="btn primary" onClick=${() => setNewOpen(true)}><${Icon} n="plus" />Neues Schema</button></div></div>
    <div class="sch-list">${S.schemas.map((s) => html`<a key=${s.id} class="sch" href=${'#schema/' + s.id} style=${{ textDecoration: 'none' }}>
      <div class="top-row"><span class="ic"><${Icon} n=${s.icon} /></span><div style=${{ flex: 1 }}><div style=${{ fontWeight: 650 }}>${s.name}</div><div class="muted" style=${{ fontSize: 12 }}>Version ${s.version}</div></div><span class=${'badge ' + (s.active ? 'b-ok' : 'b-neutral')}>${s.active ? 'Aktiv' : 'Entwurf'}</span></div>
      <div class="t2" style=${{ fontSize: 12.5 }}>${s.desc}</div>
      <div class="meta"><span><b class="num">${s.fields.length}</b> Felder</span><span><b class="num">${s.tables.length}</b> Tabellen</span><span><b class="num">${fmtNum(s.docs)}</b> Dokumente</span></div>
      ${s.quality != null ? html`<div><div style=${{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span class="muted">Feldgenauigkeit (bestätigte Werte)</span><b class="num">${pct(s.quality)}</b></div><div class="qbar"><span style=${{ width: pct(s.quality).replace(' ', '') }}></span></div></div>` : html`<div class="muted" style=${{ fontSize: 12 }}>Noch keine Qualitätsdaten: zu wenige bestätigte Dokumente.</div>`}
    </a>`)}</div>
  </div></div>
  ${newOpen && html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && setNewOpen(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Neues Schema" style=${{ padding: 16 }}>
    <div style=${{ display: 'flex', alignItems: 'center', marginBottom: 12 }}><b style=${{ fontSize: 15 }}>Neues Schema</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} onClick=${() => setNewOpen(false)} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div style=${{ display: 'grid', gap: 8 }}>
      <button class="cand" onClick=${() => { setNewOpen(false); nav('schemas/wizard'); }}><${Icon} n="wand-sparkles" c="var(--accent-h)" /><div><b>Aus Beispieldokumenten</b><div class="muted" style=${{ fontSize: 12 }}>Docuvate schlägt Felder und Tabellen vor, Sie entscheiden.</div></div><${Sim} /></button>
      <button class="cand" onClick=${() => { const id = A.newSchema('Neues Schema'); setNewOpen(false); nav('schema/' + id); }}><${Icon} n="square-plus" /><div><b>Leer beginnen</b><div class="muted" style=${{ fontSize: 12 }}>Felder selbst anlegen.</div></div></button>
      <div class="section-t">Aus Vorlage</div>
      <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6 }}>${TEMPLATES.map((t) => html`<button key=${t.id} class="cand" onClick=${() => { const id = A.newSchema(t.name, t.icon); setNewOpen(false); nav('schema/' + id); }}><${Icon} n=${t.icon} />${t.name}</button>`)}</div>
      <div class="section-t">Vorhandenes kopieren</div>
      <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>${S.schemas.map((s) => html`<button key=${s.id} class="chip" onClick=${() => { const id = A.newSchema(s.name + ' (Kopie)', s.icon, s); setNewOpen(false); nav('schema/' + id); }}>${s.name}</button>`)}</div>
    </div></div></div>`}
  </${Fragment}>`;
}

function SchemaEditor({ id, sub }) {
  const { S, A } = useApp();
  const s = S.schemas.find((x) => x.id === id);
  const [tab, setTab] = useState(sub === 'test' ? 'test' : 'fields');
  const [selId, setSelId] = useState(s?.fields[0]?.id);
  if (!s) return html`<div class="empty"><h3>Schema nicht gefunden</h3><a class="btn" href="#schemas">Zur Übersicht</a></div>`;
  const upd = (patch) => A.updateSchema(s.id, patch);
  const sel = s.fields.find((x) => x.id === selId) || s.tables.find((x) => x.id === selId);
  const isTable = sel && s.tables.includes(sel);
  const updField = (patch) => upd({ fields: s.fields.map((x) => (x.id === sel.id ? { ...x, ...patch } : x)), dirty: true });
  const updTable = (patch) => upd({ tables: s.tables.map((x) => (x.id === sel.id ? { ...x, ...patch } : x)), dirty: true });
  const addField = () => { const nf = sf('f' + uid(), 'Neues Feld', 'text'); upd({ fields: [...s.fields, nf], dirty: true }); setSelId(nf.id); setTab('fields'); };
  const addTable = () => { const nt = { id: 't' + uid(), name: 'Neue Tabelle', desc: '', card: 'many', cols: [{ id: 'c1', name: 'Spalte 1', type: 'text', required: true }] }; upd({ tables: [...s.tables, nt], dirty: true }); setSelId(nt.id); setTab('tables'); };
  const TABS = [['fields', 'Felder'], ['tables', 'Tabellen'], ['assign', 'Zuordnung'], ['valid', 'Validierung'], ['quality', 'Qualität'], ['versions', 'Versionen'], ['test', 'Testen']];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: '#schemas' }, { t: s.name }]} />
  <div class="se-wrap">
    <div class="se-tabs" role="tablist">
      ${TABS.map(([k, l]) => html`<button key=${k} role="tab" aria-selected=${tab === k} class=${'rtab' + (tab === k ? ' on' : '')} onClick=${() => setTab(k)}>${l}</button>`)}
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
        ${s.dirty ? html`<span class="badge b-warn">Entwurf v${s.version + 1}</span>` : html`<span class="badge b-ok">v${s.version} ${s.active ? 'aktiv' : ''}</span>`}
        <button class="btn sm" onClick=${() => A.toast(s.name + '.dvschema.json exportiert (Prototyp).')}><${Icon} n="download" s=${14} />Export</button>
        <button class="btn sm primary" disabled=${!s.dirty} title=${s.dirty ? '' : 'Keine Änderungen gegenüber der aktiven Version'} onClick=${() => A.activateSchema(s.id)}><${Icon} n="rocket" s=${14} />v${s.version + 1} aktivieren</button>
      </span>
    </div>
    <div class="se-body">${tab === 'test' ? html`<${SchemaTest} s=${s} />` : tab === 'assign' ? html`<${SchemaAssign} s=${s} upd=${upd} />` : tab === 'versions' ? html`<${SchemaVersions} s=${s} />` : tab === 'quality' ? html`<${SchemaQuality} s=${s} />` : tab === 'valid' ? html`<${SchemaValid} s=${s} />`
    : html`<div class="se">
      <aside class="pane l" style=${{ width: 'auto' }} aria-label="Gliederung">
        <div class="pane-h">Felder<span class="r"><button class="icon-btn" style=${{ width: 24, height: 24 }} onClick=${addField} aria-label="Feld hinzufügen" title="Feld hinzufügen"><${Icon} n="plus" s=${15} /></button></span></div>
        <div style=${{ padding: 6 }}>${s.fields.map((x) => html`<button key=${x.id} class=${'ol-item' + (selId === x.id ? ' on' : '')} onClick=${() => { setSelId(x.id); setTab('fields'); }}><${Icon} n=${typeOf(x.type).icon} s=${14} />${x.name}${x.required ? html`<span class="req" title="Pflicht">*</span>` : null}<span class="ty">${typeOf(x.type).label}</span></button>`)}</div>
        <div class="pane-h">Tabellen<span class="r"><button class="icon-btn" style=${{ width: 24, height: 24 }} onClick=${addTable} aria-label="Tabelle hinzufügen" title="Tabelle hinzufügen"><${Icon} n="plus" s=${15} /></button></span></div>
        <div style=${{ padding: 6 }}>${s.tables.length ? s.tables.map((t) => html`<button key=${t.id} class=${'ol-item' + (selId === t.id ? ' on' : '')} onClick=${() => { setSelId(t.id); setTab('tables'); }}><${Icon} n="table-2" s=${14} />${t.name}<span class="ty">${t.cols.length} Spalten</span></button>`) : html`<div class="muted" style=${{ padding: '4px 10px', fontSize: 12 }}>Keine Tabellen</div>`}</div>
      </aside>
      <section style=${{ overflow: 'auto', padding: '14px 18px' }}>
        ${!sel ? html`<div class="empty"><p>Legen Sie links ein Feld oder eine Tabelle an.</p><button class="btn" onClick=${addField}>Feld hinzufügen</button></div>`
        : isTable ? html`<${TableDef} t=${sel} upd=${updTable} onDelete=${() => { upd({ tables: s.tables.filter((x) => x !== sel), dirty: true }); setSelId(s.fields[0]?.id); }} />`
        : html`<${FieldDef} fl=${sel} upd=${updField} onDelete=${() => { upd({ fields: s.fields.filter((x) => x !== sel), dirty: true }); setSelId(s.fields[0]?.id); }} />`}
      </section>
      <aside class="pane r" aria-label="Beispiel"><div class="pane-h">Beispiel und Beleg<span class="r"><${Sim} /></span></div>
        <div style=${{ padding: 12, display: 'grid', gap: 10 }}>
          <select class="input"><option>RE_2026-1187_Moebelwerk.pdf</option><option>RE_2026-1153_Moebelwerk.pdf</option><option>Druckerei_Wellen_RE-40211.pdf</option></select>
          <div style=${{ transform: 'scale(.52)', transformOrigin: 'top left', height: 400, width: 560 }}><${MiniPage} doc=${S.docs.find((d) => d.schema === s.id && d.fields.length) || S.docs[0]} highlight=${isTable ? null : sel?.id} /></div>
          ${sel && !isTable ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Testergebnis für „${sel.name}“</div>${(() => { const v = (S.docs.find((d) => d.schema === s.id && d.fields.find((x) => x.key === sel.id)) || {}).fields?.find((x) => x.key === sel.id); return v ? html`<div class="cand"><b>${fmtVal(v)}</b><span class=${'badge ' + confTone(v.conf)}>${pct(v.conf)}</span></div>` : html`<div class="muted">Kein Wert gefunden. Ergänzen Sie positive Beispiele.</div>`; })()}</div>` : null}
        </div></aside>
    </div>`}</div>
  </div></${Fragment}>`;
}

function FieldDef({ fl, upd, onDelete }) {
  const [pos, setPos] = useState(''); const [neg, setNeg] = useState('');
  return html`<div style=${{ maxWidth: 640 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><input class="input" style=${{ fontSize: 16, fontWeight: 650, height: 34 }} value=${fl.name} onInput=${(e) => upd({ name: e.target.value })} aria-label="Feldname" /><button class="icon-btn" onClick=${onDelete} aria-label="Feld löschen" title="Feld löschen"><${Icon} n="trash-2" /></button></div>
    <div class="form-row"><label>Bedeutung</label><textarea class="input" rows="2" placeholder="Was genau ist gemeint – und was nicht?" value=${fl.desc} onInput=${(e) => upd({ desc: e.target.value })}></textarea></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 6 }}>Datentyp</label><div class="typegrid">${FIELD_TYPES.map((t) => html`<button key=${t.id} class=${fl.type === t.id ? 'on' : ''} aria-pressed=${fl.type === t.id} onClick=${() => upd({ type: t.id })}><${Icon} n=${t.icon} s=${14} />${t.label}</button>`)}</div></div>
    <div class="form-row"><label>Pflicht</label><span style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><${Toggle} on=${fl.required} set=${(v) => upd({ required: v })} label="Pflichtfeld" /><span class="muted" style=${{ fontSize: 12 }}>${fl.required ? 'Fehlt der Wert, erscheint eine Aufgabe im Eingang.' : 'Darf fehlen.'}</span></span></div>
    <div class="form-row"><label>Anzahl</label><div class="seg">${[['one', 'Ein Wert'], ['many', 'Mehrere']].map(([k, l]) => html`<button key=${k} class=${fl.card === k ? 'on' : ''} onClick=${() => upd({ card: k })}>${l}</button>`)}</div></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 4 }}>Positive Beispiele</label><div><div class="ex">${fl.pos.map((p) => html`<span key=${p} class="chip">${p}<button aria-label="entfernen" onClick=${() => upd({ pos: fl.pos.filter((x) => x !== p) })}><${Icon} n="x" s=${11} /></button></span>`)}</div><form onSubmit=${(e) => { e.preventDefault(); if (pos.trim()) { upd({ pos: [...fl.pos, pos.trim()] }); setPos(''); } }}><input class="input" style=${{ marginTop: 4 }} placeholder="Beispielwert, Enter" value=${pos} onInput=${(e) => setPos(e.target.value)} /></form></div></div>
    <div class="form-row" style=${{ alignItems: 'start' }}><label style=${{ paddingTop: 4 }}>Negative Beispiele</label><div><div class="ex">${fl.neg.map((p) => html`<span key=${p} class="chip">${p}<button aria-label="entfernen" onClick=${() => upd({ neg: fl.neg.filter((x) => x !== p) })}><${Icon} n="x" s=${11} /></button></span>`)}</div><form onSubmit=${(e) => { e.preventDefault(); if (neg.trim()) { upd({ neg: [...fl.neg, neg.trim()] }); setNeg(''); } }}><input class="input" style=${{ marginTop: 4 }} placeholder="Leicht verwechselbar, aber falsch" value=${neg} onInput=${(e) => setNeg(e.target.value)} /></form></div></div>
    <p class="muted" style=${{ fontSize: 12 }}>Beispiele trainieren die semantische Erkennung. Schlüsselwörter oder reguläre Ausdrücke sind nicht nötig.</p>
    <details class="adv"><summary>Erweitert: Normalisierung, Validierung, Erkennungsrichtlinie</summary>
      <div class="form-row"><label>Technischer Name</label><input class="input" value=${fl.key} onInput=${(e) => upd({ key: e.target.value.replace(/\W/g, '_') })} /></div>
      <div class="form-row"><label>Normalisierung</label><select class="input" value=${fl.norm} onChange=${(e) => upd({ norm: e.target.value })}><option value="">Standard für ${typeOf(fl.type).label}</option><option>ISO 8601</option><option>Leerzeichen entfernen</option><option>Großbuchstaben</option></select></div>
      <div class="form-row"><label>Validierung</label><input class="input" placeholder="z. B. Datum ≤ heute" value=${fl.valid} onInput=${(e) => upd({ valid: e.target.value })} /></div>
      <div class="form-row"><label>Unsicher unter</label><span style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="range" min="0.5" max="0.99" step="0.01" value=${fl.threshold} onInput=${(e) => upd({ threshold: Number(e.target.value) })} style=${{ accentColor: 'var(--accent)' }} aria-label="Konfidenzschwelle" /><b class="num">${pct(fl.threshold)}</b></span></div>
      <div class="form-row"><label>Richtlinie</label><select class="input" value=${fl.policy} onChange=${(e) => upd({ policy: e.target.value })}><option value="review-below">Unter Schwelle prüfen lassen</option><option value="always">Immer prüfen</option><option value="auto">Kalibriert automatisch bestätigen</option><option value="abstain">Unter Schwelle leer lassen</option></select></div>
      <div class="form-row"><label>Beleg nötig</label><${Toggle} on=${fl.evidence} set=${(v) => upd({ evidence: v })} label="Beleg nötig" /></div>
      <p class="muted" style=${{ fontSize: 12 }}>Klassifikations-Konfidenz (gehört das Dokument zu diesem Schema?) und Extraktions-Konfidenz (ist dieser Wert richtig?) werden getrennt bewertet.</p>
    </details></div>`;
}
function TableDef({ t, upd, onDelete }) {
  const setCol = (i, patch) => upd({ cols: t.cols.map((c, k) => (k === i ? { ...c, ...patch } : c)) });
  return html`<div style=${{ maxWidth: 760 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}><input class="input" style=${{ fontSize: 16, fontWeight: 650, height: 34 }} value=${t.name} onInput=${(e) => upd({ name: e.target.value })} aria-label="Tabellenname" /><button class="icon-btn" onClick=${onDelete} aria-label="Tabelle löschen"><${Icon} n="trash-2" /></button></div>
    <div class="form-row"><label>Bedeutung</label><input class="input" value=${t.desc} onInput=${(e) => upd({ desc: e.target.value })} /></div>
    <div class="form-row"><label>Datensätze</label><div class="seg">${[['many', 'Wiederholend (eine Zeile = ein Datensatz)'], ['one', 'Einzelne Matrix']].map(([k, l]) => html`<button key=${k} class=${t.card === k ? 'on' : ''} onClick=${() => upd({ card: k })}>${l}</button>`)}</div></div>
    <div class="section-t">Spalten</div>
    <div class="panel"><table class="grid"><thead><tr><th>Spalte</th><th>Typ</th><th>Pflicht</th><th></th></tr></thead><tbody>
      ${t.cols.map((c, i) => html`<tr key=${c.id}><td style=${{ padding: '0 4px' }}><input class="input" value=${c.name} onInput=${(e) => setCol(i, { name: e.target.value })} aria-label="Spaltenname" /></td><td style=${{ padding: '0 4px', width: 170 }}><select class="input" value=${c.type} onChange=${(e) => setCol(i, { type: e.target.value })}>${FIELD_TYPES.map((x) => html`<option key=${x.id} value=${x.id}>${x.label}</option>`)}</select></td><td><${Toggle} on=${c.required} set=${(v) => setCol(i, { required: v })} label=${'Pflicht: ' + c.name} /></td><td class="r"><button class="icon-btn" aria-label="Spalte entfernen" onClick=${() => upd({ cols: t.cols.filter((_, k) => k !== i) })}><${Icon} n="x" s=${14} /></button></td></tr>`)}
    </tbody></table><div style=${{ padding: 8 }}><button class="btn sm" onClick=${() => upd({ cols: [...t.cols, { id: 'c' + uid(), name: 'Neue Spalte', type: 'text', required: false }] })}><${Icon} n="plus" s=${14} />Spalte</button></div></div>
    <p class="muted" style=${{ fontSize: 12, marginTop: 10 }}>Die semantische Tabelle ist unabhängig von der Geometrie im PDF: verbundene Zellen, mehrere Abschnitte oder Zwischensummen werden auf diese Datensätze abgebildet.</p>
    <div class="section-t">Beziehung</div><div class="form-row"><label>Gehört zu</label><span>Dokument (1:n) · Summe „Gesamt“ ↔ Feld „Gesamtbetrag“ minus Steuer</span></div></div>`;
}
function SchemaAssign({ s, upd }) {
  return html`<div class="pad" style=${{ maxWidth: 780 }}>
    <h2 style=${{ fontSize: 16, margin: '0 0 6px' }}>Wann gilt dieses Schema?</h2><p class="muted" style=${{ marginTop: 0 }}>Jedes Dokument zeigt im Inspektor, über welchen Weg sein Schema zugeordnet wurde.</p>
    <div class="srow"><div><div class="n">Labels</div><div class="d">Dokumente mit diesen Labels erhalten das Schema.</div></div><div>${s.assign.labels.map((l) => html`<span key=${l} class="chip on" style=${{ marginRight: 4 }}>${l}</span>`)}<button class="btn sm ghost">+ Label</button></div></div>
    <div class="srow"><div><div class="n">Dokumenttyp</div><div class="d">Ergebnis der Klassifikation.</div></div><div>${s.assign.types.length ? s.assign.types.map((l) => html`<span key=${l} class="chip" style=${{ marginRight: 4 }}>${l}</span>`) : html`<span class="muted">keiner</span>`}</div></div>
    <div class="srow"><div><div class="n">Gelernte Vorschläge</div><div class="d">Docuvate schlägt das Schema vor, wenn ein Dokument ähnlich zu bestätigten ist. Zuordnung bleibt ein Vorschlag, bis jemand sie bestätigt.</div></div><div><${Toggle} on=${s.assign.learned} set=${(v) => upd({ assign: { ...s.assign, learned: v }, dirty: true })} label="Gelernte Vorschläge" /></div></div>
    <div class="srow"><div><div class="n">Manuell</div><div class="d">Im Dokument über „Schema zuordnen“.</div></div><div><${Toggle} on=${s.assign.manual} set=${(v) => upd({ assign: { ...s.assign, manual: v }, dirty: true })} label="Manuelle Zuordnung" /></div></div></div>`;
}
function SchemaValid({ s }) {
  const rules = s.fields.filter((x) => x.valid).map((x) => [x.name, x.valid]);
  return html`<div class="pad" style=${{ maxWidth: 780 }}><h2 style=${{ fontSize: 16, margin: '0 0 6px' }}>Validierung</h2><p class="muted" style=${{ marginTop: 0 }}>Geschäftsregeln prüfen bestätigte Werte. Sie erkennen nichts; sie melden Widersprüche.</p>
    <section class="panel">${rules.length ? rules.map(([n, r]) => html`<div key=${n} class="task"><div class="ti" style=${{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><${Icon} n="shield-check" /></div><div><div class="tt">${n}</div><div class="td">${r}</div></div><span class="badge b-ok">2 Verstöße in 312</span></div>`) : html`<div class="empty"><p>Keine Regeln. Legen Sie sie im Feld unter „Erweitert“ an.</p></div>`}
      <div class="task"><div class="ti" style=${{ background: 'var(--elev)' }}><${Icon} n="coins" /></div><div><div class="tt">Währungen nie mischen</div><div class="td">Summen und Vergleiche nur innerhalb einer Währung · immer aktiv</div></div><span class="badge b-neutral">System</span></div></section></div>`;
}
function SchemaQuality({ s }) {
  const rows = s.fields.map((x, i) => ({ n: x.name, p: [0.99, 0.97, 0.96, 0.9, 0.93, 0.71, 0.88][i % 7], cov: [1, 0.99, 1, 0.97, 0.94, 0.62, 0.8][i % 7] }));
  return html`<div class="pad" style=${{ maxWidth: 860 }}><div class="ph"><div><h1 style=${{ fontSize: 17 }}>Qualität</h1><p>Gemessen an ${fmtNum(s.docs)} Dokumenten mit bestätigten Werten. Getrennt vom Trainingsbestand.</p></div><div class="act"><${Sim} t="Kennzahlen simuliert" /></div></div>
    <section class="panel"><table class="grid"><thead><tr><th>Feld</th><th>Genauigkeit</th><th class="r">Abdeckung</th><th class="r">Automatisch bestätigt</th></tr></thead><tbody>
      ${rows.map((r) => html`<tr key=${r.n}><td>${r.n}</td><td><div style=${{ display: 'flex', alignItems: 'center', gap: 8 }}><div class="qbar" style=${{ width: 140 }}><span style=${{ width: r.p * 100 + '%', background: r.p < 0.85 ? 'var(--warn)' : 'var(--ok)' }}></span></div><span class="num">${pct(r.p)}</span></div></td><td class="r num">${pct(r.cov)}</td><td class="r num">${pct(Math.max(0, r.cov - 0.25))}</td></tr>`)}
    </tbody></table></section><p class="muted" style=${{ fontSize: 12 }}>Abdeckung: Anteil der Dokumente, bei denen Docuvate einen Wert vorschlägt statt sich zu enthalten. Höhere Schwellen tauschen Abdeckung gegen Genauigkeit.</p></div>`;
}
function SchemaVersions({ s }) {
  return html`<div class="pad" style=${{ maxWidth: 780 }}><h2 style=${{ fontSize: 16, margin: '0 0 10px' }}>Versionen</h2><section class="panel">
    ${s.dirty ? html`<div class="task"><div class="ti" style=${{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><${Icon} n="pencil" /></div><div><div class="tt">v${s.version + 1} · Entwurf</div><div class="td">Ungespeicherte Änderungen gegenüber v${s.version}. Erst nach dem Aktivieren wird neu analysiert; bestätigte Werte bleiben.</div></div><span></span></div>` : null}
    ${s.versions.map((v) => html`<div key=${v.v} class="task"><div class="ti" style=${{ background: v.active ? 'var(--ok-soft)' : 'var(--elev)', color: v.active ? 'var(--ok)' : 'var(--muted)' }}><${Icon} n=${v.active ? 'circle-check' : 'history'} /></div><div><div class="tt">v${v.v}${v.active ? ' · aktiv' : ''}</div><div class="td">${fmtDate(v.date)} · ${v.who} · ${v.note}</div></div><span>${v.active ? null : html`<button class="btn sm ghost">Vergleichen</button>`}</span></div>`)}</section></div>`;
}
function SchemaTest({ s }) {
  const { S } = useApp();
  const [ran, setRan] = useState(false);
  const docs = S.docs.filter((d) => d.schema === s.id && d.fields.length);
  return html`<div class="pad"><div class="ph"><div><h1 style=${{ fontSize: 17 }}>Schema testen</h1><p>Der Entwurf läuft gegen ausgewählte Dokumente. Nichts wird gespeichert, bestätigte Werte bleiben unberührt.</p></div><div class="act"><${Sim} /><button class="btn primary" onClick=${() => setRan(true)}><${Icon} n="play" />${ran ? 'Erneut testen' : 'Test starten'}</button></div></div>
    ${!ran ? html`<div class="panel"><div class="empty"><div class="ico"><${Icon} n="flask-conical" s=${22} /></div><h3>${docs.length} Testdokumente ausgewählt</h3><p>${docs.map((d) => d.title).join(' · ')}</p></div></div>`
    : html`<section class="panel scroll-x"><table class="grid"><thead><tr><th>Dokument</th>${s.fields.map((x) => html`<th key=${x.id}>${x.name}${x.required ? html`<span class="req">*</span>` : null}</th>`)}</tr></thead><tbody>
      ${docs.map((d) => html`<tr key=${d.id}><td><a href=${'#doc/' + d.id}>${d.title}</a></td>${s.fields.map((x) => { const v = d.fields.find((y) => y.key === x.id); if (!v || v.value == null) return html`<td key=${x.id} class="miss" style=${{ color: x.required ? 'var(--err)' : 'var(--muted)', fontStyle: 'italic' }}>${x.required ? 'fehlt' : 'leer'}</td>`; const ok = ['confirmed', 'corrected'].includes(v.st); return html`<td key=${x.id} title=${ok ? 'stimmt mit bestätigtem Wert überein' : 'nicht bestätigt'}><${ValState} st=${ok ? 'confirmed' : v.conf < x.threshold ? 'suggested' : 'extracted'} conf=${v.conf} /><span class="num">${fmtVal(v)}</span> <span class="muted num" style=${{ fontSize: 11 }}>${pct(v.conf)}</span></td>`; })}</tr>`)}
    </tbody></table></section>
    <div style=${{ display: 'flex', gap: 16, marginTop: 10 }} class="muted"><span><span class="val-state" style=${{ background: 'var(--ok)' }}></span>gleich bestätigtem Wert</span><span><span class="val-state" style=${{ background: 'var(--text-2)' }}></span>erkannt</span><span><span class="val-state" style=${{ background: 'var(--warn)' }}></span>unter Schwelle</span><span style=${{ color: 'var(--err)' }}>fehlt = Pflichtfeld ohne Wert</span></div>`}
  </div>`;
}

function SchemaWizard() {
  const { S, A } = useApp();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(['d13']);
  const [props, setProps] = useState([
    { id: 'p1', name: 'Lieferscheinnummer', type: 'ref', seen: 5, conf: 0.94, st: 'open' }, { id: 'p2', name: 'Lieferdatum', type: 'date', seen: 5, conf: 0.91, st: 'open' }, { id: 'p3', name: 'Lieferant', type: 'org', seen: 5, conf: 0.97, st: 'open' },
    { id: 'p4', name: 'Bestellnummer', type: 'ref', seen: 4, conf: 0.78, st: 'open' }, { id: 'p5', name: 'Gewicht', type: 'quantity', seen: 2, conf: 0.55, st: 'open' }, { id: 'p6', name: 'Positionen (Tabelle)', type: 'table', seen: 5, conf: 0.88, st: 'open' },
  ]);
  const STEPS = ['Beispiele wählen', 'Analysieren', 'Vorschläge prüfen', 'Testen', 'Qualität', 'Aktivieren'];
  const cands = S.docs.filter((d) => !d.schema || d.id === 'd13').concat(S.docs.filter((d) => d.schema === 'invoice').slice(0, 3));
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: '#schemas' }, { t: 'Aus Beispielen' }]} /><div class="content"><div class="pad" style=${{ maxWidth: 980 }}>
    <div class="steps">${STEPS.map((l, i) => html`<span key=${l} class=${i === step ? 'on' : i < step ? 'done' : ''}>${i < step ? html`<${Icon} n="check" s=${12} />` : html`<b class="num">${i + 1}</b>`} ${l}</span>`)}<${Sim} t="Analyse simuliert" /></div>
    ${step === 0 ? html`<div class="ph"><div><h1 style=${{ fontSize: 17 }}>Wählen Sie 3–10 typische Dokumente</h1><p>Je unterschiedlicher die Layouts, desto besser verallgemeinert das Schema.</p></div></div>
      <section class="panel">${cands.map((d) => html`<label key=${d.id} class="task" style=${{ cursor: 'pointer' }}><input type="checkbox" class="cb" checked=${picked.includes(d.id)} onChange=${() => setPicked(picked.includes(d.id) ? picked.filter((x) => x !== d.id) : [...picked, d.id])} /><div><div class="tt">${d.title}</div><div class="td">${d.from} · ${d.pages} S.</div></div><${Badge} state=${d.state} /></label>`)}</section>
      <div style=${{ marginTop: 12 }}><button class="btn primary" disabled=${picked.length < 1} onClick=${() => setStep(1)}>Mit ${picked.length} Dokumenten analysieren</button></div>`
    : step === 1 ? html`<div class="panel" style=${{ padding: 16 }}><b>Wiederkehrende Angaben werden gesucht …</b>${['Text und Layout lesen', 'Gleiche Stellen über Dokumente abgleichen', 'Typen bestimmen', 'Tabellen erkennen'].map((l, i) => html`<div key=${l} class="task" style=${{ padding: '6px 0' }}><${Icon} n="circle-check" c="var(--ok)" /><span>${l}</span><span></span></div>`)}<button class="btn primary" style=${{ marginTop: 8 }} onClick=${() => setStep(2)}>Vorschläge ansehen</button></div>`
    : step === 2 ? html`<div class="ph"><div><h1 style=${{ fontSize: 17 }}>${props.length} Vorschläge</h1><p>Übernehmen, umbenennen oder verwerfen. Nichts wird angelegt, bevor Sie aktivieren.</p></div><div class="act"><button class="btn" onClick=${() => setProps(props.map((x) => ({ ...x, st: x.conf >= 0.85 ? 'ok' : x.st })))}>Alle ab 85 % übernehmen</button></div></div>
      <section class="panel">${props.map((p) => html`<div key=${p.id} class="task" style=${{ opacity: p.st === 'rejected' ? 0.5 : 1 }}><div class="ti" style=${{ background: 'var(--elev)' }}><${Icon} n=${p.type === 'table' ? 'table-2' : typeOf(p.type).icon} /></div>
        <div style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><input class="input" style=${{ maxWidth: 240 }} value=${p.name} onInput=${(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} aria-label="Name" /><span class="muted" style=${{ fontSize: 12, whiteSpace: 'nowrap' }}>in ${p.seen} von 5 · ${p.type === 'table' ? 'Tabelle' : typeOf(p.type).label}</span><span class=${'badge ' + confTone(p.conf)}>${pct(p.conf)}</span></div>
        <span style=${{ display: 'flex', gap: 4 }}><button class="btn sm" aria-pressed=${p.st === 'ok'} onClick=${() => setProps(props.map((x) => (x.id === p.id ? { ...x, st: 'ok' } : x)))}>Übernehmen</button><button class="btn sm ghost" aria-pressed=${p.st === 'rejected'} onClick=${() => setProps(props.map((x) => (x.id === p.id ? { ...x, st: 'rejected' } : x)))}>Verwerfen</button></span></div>`)}</section>
      <div style=${{ marginTop: 12, display: 'flex', gap: 6 }}><button class="btn" onClick=${() => setStep(1)}>Zurück</button><button class="btn primary" disabled=${!props.some((p) => p.st === 'ok')} onClick=${() => setStep(3)}>Mit ${props.filter((p) => p.st === 'ok').length} Feldern testen</button></div>`
    : step === 3 ? html`<section class="panel scroll-x"><table class="grid"><thead><tr><th>Weiteres Beispiel</th>${props.filter((p) => p.st === 'ok').map((p) => html`<th key=${p.id}>${p.name}</th>`)}</tr></thead><tbody>${['LS-55102', 'LS-55140', 'LS-55188'].map((n, i) => html`<tr key=${n}><td>Lieferschein ${n}</td>${props.filter((p) => p.st === 'ok').map((p, k) => html`<td key=${p.id} class=${(i + k) % 4 === 3 ? 'unc' : ''}>${(i + k) % 4 === 3 ? 'unsicher' : p.type === 'date' ? '2' + (6 + i) + '.11.2026' : p.type === 'org' ? 'Möbelwerk Lindtal GmbH' : p.type === 'table' ? (3 + i) + ' Zeilen' : n}</td>`)}</tr>`)}</tbody></table></section><div style=${{ marginTop: 12, display: 'flex', gap: 6 }}><button class="btn" onClick=${() => setStep(2)}>Zurück</button><button class="btn primary" onClick=${() => setStep(4)}>Qualität ansehen</button></div>`
    : step === 4 ? html`<div class="panel" style=${{ padding: 16 }}><b>Erwartete Qualität</b><p class="muted">Auf 3 nicht gesehenen Dokumenten: ${props.filter((p) => p.st === 'ok').length * 3 - 2} von ${props.filter((p) => p.st === 'ok').length * 3} Werten richtig, 2 als unsicher markiert, 0 falsch bestätigt.</p><div class="qbar" style=${{ width: 300 }}><span style=${{ width: '88%' }}></span></div><div style=${{ marginTop: 12, display: 'flex', gap: 6 }}><button class="btn" onClick=${() => setStep(3)}>Zurück</button><button class="btn primary" onClick=${() => setStep(5)}>Weiter</button></div></div>`
    : html`<div class="panel" style=${{ padding: 16 }}><b>Schema „Lieferschein“ v1</b><p class="muted">Nach dem Aktivieren analysiert Docuvate passende Dokumente im Hintergrund. Vorhandene Bestätigungen bleiben unberührt.</p><button class="btn primary" onClick=${() => { const id = A.newSchema('Lieferschein', 'truck', { fields: props.filter((p) => p.st === 'ok' && p.type !== 'table').map((p) => sf('w' + uid(), p.name, p.type, p.conf > 0.9)), tables: props.some((p) => p.st === 'ok' && p.type === 'table') ? [{ id: 'items', name: 'Positionen', desc: '', card: 'many', cols: [{ id: 'd', name: 'Artikel', type: 'text', required: true }, { id: 'q', name: 'Menge', type: 'decimal', required: true }] }] : [] }); A.activateSchema(id); nav('schema/' + id); }}><${Icon} n="rocket" />Version 1 aktivieren</button></div>`}
  </div></div></${Fragment}>`;
}

/* ---------- data views ---------- */
let VIEWS = {
  invoices: { name: 'Rechnungen', schema: 'invoice', icon: 'receipt-text', cols: ['number', 'vendor', 'date', 'due', 'total', 'tax'] },
  energy: { name: 'Energieverbrauch', schema: 'energy', icon: 'zap', cols: ['meter', 'period', 'usage', 'amount', 'advance'] },
  contracts: { name: 'Mietverträge', schema: 'contract', icon: 'file-signature', cols: ['parties', 'start', 'rent', 'notice'] },
};
const curOf = (text) => { const m = String(text).match(/€|EUR|CHF|USD|\$|£|GBP/); return m ? { '€': 'EUR', $: 'USD', '£': 'GBP' }[m[0]] || m[0] : null; };
function DataViews({ sub }) {
  const { S, A } = useApp();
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
  if (!vid) return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="table-2" s=${22} /></div><h3>Noch keine Datenansicht</h3><p>Jedes aktive Schema bekommt automatisch eine Datenansicht.</p><a class="btn primary" href="#schemas">Schema anlegen</a></div></div></${Fragment}>`;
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
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten', href: '#data' }, { t: v.name }]} />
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
            ${list.map((r) => html`<tr key=${r.documentId}>${layer === 'current' ? html`<td><input type="checkbox" aria-label=${'Auswählen: ' + r.title} checked=${sel.includes(r.documentId)} onChange=${() => setSel(sel.includes(r.documentId) ? sel.filter((x) => x !== r.documentId) : [...sel, r.documentId])} /></td>` : null}<td><a href=${'#doc/' + r.documentId}>${r.title}</a></td>${cols.map((c) => html`<td key=${c.key} class=${moneyCols.includes(c) ? 'r' : ''}>${cell(r, c)}</td>`)}<td><button class="btn sm ghost" onClick=${() => setRevOf(r.documentId)}>${r.publishedRevision ? 'v' + r.publishedRevision : '—'}${r.changedSincePublished ? html` <span class="badge b-warn">geändert</span>` : null}</button></td></tr>`)}
            ${moneyCols.length ? html`<tr class="sum"><td colSpan=${layer === 'current' ? 2 : 1}><span class="muted">Summe${g != null ? ' ' + g : ''}</span></td>${cols.map((c) => html`<td key=${c.key} class="r num">${moneyCols.includes(c) ? sums(list, c.key) : ''}</td>`)}<td></td></tr>` : null}</${Fragment}>`; })}</tbody></table>`}
      </div>
    </div>
  </div></div>
  ${revOf && html`<div class="drawer" role="dialog" aria-label="Revisionen"><div class="dh"><${Icon} n="git-commit-horizontal" />Revisionen<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => setRevOf(null)}><${Icon} n="x" /></button></div>
    <div class="db">${!revs ? html`<p class="muted">Wird geladen …</p>` : !revs.length ? html`<p class="muted">Noch keine veröffentlichte Revision. Veröffentlichen ist ein bewusster Schritt; danach ist die Revision unveränderlich.</p>` : revs.map((x) => html`<div key=${x.revision} class="task" style=${{ padding: '8px 0' }}><div><div class="tt">Revision ${x.revision} · Schema v${x.schemaVersion}</div><div class="td">${x.publishedAt ? new Date(x.publishedAt).toLocaleString('de-DE') : ''}</div></div></div>`)}</div></div>`}
  </${Fragment}>`;
}

/* ---------- connectors ---------- */
const PLUGIN_DE = { gmail: ['Google Mail', 'Anhänge aus Ihrem Postfach importieren.', 'mail'], outlook: ['Microsoft Outlook', 'Anhänge aus Ihrem Microsoft-Postfach importieren.', 'mail'], paperless: ['Paperless-ngx', 'Dokumente und Metadaten aus Paperless-ngx importieren.', 'archive'], home_assistant: ['Home Assistant', 'Veröffentlichte Daten an Ihren Smart-Home-Hub senden.', 'house'], amazon_s3: ['Amazon S3', 'Dateien aus einem Bucket importieren oder dorthin ablegen.', 'cloud'], sftp_fetch: ['SFTP-Server abholen', 'Dateien periodisch von einem SFTP-Server oder NAS importieren.', 'server'] };
function Connectors() {
  const [data, setData] = useState(null);
  useEffect(() => { Promise.all([api('/connectors/catalog'), api('/connectors/installations')]).then(([c, i]) => setData({ plugins: c.plugins, installs: i.installations ?? [] })).catch((e) => setData({ error: e.message })); }, []);
  const meta = (id) => PLUGIN_DE[id] || [id, '', 'plug'];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Connectoren' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Connectoren</h1><p>Woher Dokumente kommen und wohin veröffentlichte Daten gehen.</p></div></div>
    ${!data ? html`<p class="muted">Wird geladen …</p>` : data.error ? html`<div class="reason"><${Icon} n="triangle-alert" c="var(--err)" /><span>Connectoren konnten nicht geladen werden: ${data.error}</span></div>` : html`
    <div class="section-t" style=${{ marginTop: 0 }}>Meine Verbindungen</div>
    ${data.installs.length ? html`<section class="panel" style=${{ marginBottom: 18 }}>${data.installs.map((c) => { const [n, , ic] = meta(c.pluginId); return html`<div key=${c.id} class="conn"><div class="ic"><${Icon} n=${ic} /></div><div><div style=${{ fontWeight: 600 }}>${c.displayName || c.name || n}</div><div class="muted" style=${{ fontSize: 12 }}>${n}${c.status ? ' · ' + c.status : ''}</div></div><a class="btn sm" href=${'/settings/connectors/' + encodeURIComponent(c.pluginId) + '/' + encodeURIComponent(c.id)}>Verwalten</a></div>`; })}</section>`
      : html`<p class="muted" style=${{ marginBottom: 18 }}>Noch keine Verbindung eingerichtet.</p>`}
    <div class="section-t">Verfügbar</div>
    <div class="cat">${data.plugins.map((k) => { const [n, d, ic] = meta(k.id); return html`<div key=${k.id} class="item"><div style=${{ display: 'flex', gap: 8, alignItems: 'center' }}><${Icon} n=${ic} /><b>${n}</b><span class="muted" style=${{ marginLeft: 'auto', fontSize: 12 }}>${(k.capabilities || []).map((x) => (x === 'source' ? 'Import' : 'Export')).join(' · ')}</span></div>
      <div class="t2" style=${{ fontSize: 12.5 }}>${d}</div><a class="btn sm" style=${{ justifySelf: 'start' }} href="/settings/connectors">Einrichten</a></div>`; })}</div>`}
  </div></div></${Fragment}>`;
}

/* ---------- settings ---------- */
function Settings({ sub }) {
  const { S, A } = useApp();
  const [cat, setCat] = useState(sub || 'general');
  const [cfg, setCfg] = useState(null);
  const [hw, setHw] = useState(null);
  const [admin, setAdmin] = useState(null);
  useEffect(() => { api('/settings').then(setCfg).catch(() => setCfg({})); api('/settings/hardware').then(setHw).catch(() => {}); api('/admin/access').then((a) => (a.isAdministrator ? api('/admin/users').then((u) => setAdmin(u.users)) : null)).catch(() => {}); }, []);
  const save = async (patch) => { const prev = cfg; setCfg({ ...cfg, ...patch }); try { setCfg(await Api.patchSettings(patch)); A.toast('Gespeichert.'); } catch (e) { setCfg(prev); A.toast('Nicht gespeichert: ' + e.message); } };
  const CATS = [['general', 'Allgemein', 'sliders-horizontal'], ['analysis', 'Dokumentanalyse', 'scan-text'], ['account', 'Konto und Sicherheit', 'user'], ...(admin ? [['admin', 'Administration', 'shield']] : [])];
  const Row = ({ n, d, scope, children }) => html`<div class="srow"><div><div class="n">${n}<span class=${'scope ' + { me: 'sc-me', ws: 'sc-ws', admin: 'sc-admin' }[scope]}>${{ me: 'Nur für mich', ws: 'Arbeitsbereich', admin: 'Administration' }[scope]}</span></div><div class="d">${d}</div></div><div>${children}</div></div>`;
  const body = !cfg ? html`<p class="muted">Wird geladen …</p>` : {
    general: html`<${Row} n="Sprache" d="Oberfläche und Datumsformate." scope="me"><select class="input" value=${cfg.locale || 'de'} onChange=${(e) => save({ locale: e.target.value })}><option value="de">Deutsch</option><option value="en">English</option></select></${Row}>
      <${Row} n="Thema" d="Hell oder dunkel." scope="me"><div class="seg">${[['light', 'Hell'], ['dark', 'Dunkel']].map(([k, l]) => html`<button key=${k} class=${S.theme === k ? 'on' : ''} onClick=${() => { A.setTheme(k); save({ themePreference: k }); }}>${l}</button>`)}</div></${Row}>`,
    analysis: html`<${Row} n="Unsichere Werte zurückhalten" d="Werte unter der kalibrierten Schwelle landen in „Prüfen“ statt direkt in den Daten." scope="ws"><${Toggle} on=${cfg.fieldExtractionConfidenceGateEnabled !== false} set=${(v) => save({ fieldExtractionConfidenceGateEnabled: v })} label="Schwelle" /></${Row}>
      <${Row} n="Hardware" d="Docuvate rechnet lokal; eine GPU ist nicht nötig." scope="ws"><span class="num">${hw ? (hw.gpuAvailable ? 'GPU verfügbar' : 'CPU') : '—'}</span></${Row}>`,
    account: html`<${Row} n="Name" d="" scope="me"><span>${S.user?.name ?? '—'}</span></${Row}><${Row} n="E-Mail" d="" scope="me"><span>${S.user?.email ?? '—'}</span></${Row}>
      <${Row} n="Passwort, Passkeys, Zwei-Faktor" d="Anmeldemethoden Ihres Kontos." scope="me"><a class="btn sm" href="/settings/account-security">Verwalten</a></${Row}>`,
    admin: html`<${Row} n="Mitglieder" d=${(admin?.length ?? 0) + ' Konten'} scope="admin"><a class="btn sm" href="/settings/admin/users">Verwalten</a></${Row}>
      ${(admin || []).map((u) => html`<div key=${u.id} class="srow"><div><div class="n">${u.name}</div><div class="d">${u.email}</div></div><div class="muted">${u.role === 'admin' ? 'Administration' : 'Mitglied'}${u.banned ? ' · gesperrt' : ''}</div></div>`)}`,
  }[cat];
  const title = (CATS.find((c) => c[0] === cat) || CATS[0])[1];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Einstellungen' }, { t: title }]} /><div class="content" style=${{ overflow: 'hidden' }}><div class="st">
    <nav aria-label="Einstellungen">${CATS.map(([k, l, ic]) => html`<button key=${k} class=${cat === k ? 'on' : ''} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${15} />${l}</button>`)}</nav>
    <div style=${{ overflow: 'auto' }}><div class="pad" style=${{ maxWidth: 820 }}><h1 style=${{ fontSize: 18, margin: '0 0 12px' }}>${title}</h1>${body}</div></div>
  </div></div></${Fragment}>`;
}

/* ---------- concept & migration ---------- */
function Concept() {
  const map = [
    ['Dashboard', 'Übersicht + Eingang', 'Entscheidungen statt Kennzahlen; Eingang als eigene Aufgabenliste', 'vorhanden → umgebaut'],
    ['Bibliothek, Posteingang, Prüfen, Duplikate (Ribbon-Links)', 'Seitenleiste: Dokumente, Eingang, Prüfen, Duplikate', 'Eine Navigationsebene statt Hauptnavigation + Ribbon-Links', 'vorhanden'],
    ['Ordner (eigene Seite)', 'Ordnerbaum in der Bibliothek', 'Ordner, intelligente Ordner und gespeicherte Ansichten in einem Bereich', 'vorhanden → zusammengeführt'],
    ['Dokument-Detail mit Prüf-Panel, Tabellen unten', 'Editor: Ribbon, Struktur links, Inspektor rechts, Statusleiste', 'Inspektor folgt der Auswahl; Tabs ändern die Auswahl nicht', 'vorhanden → neu komponiert'],
    ['Feldprüfung im Seitenpanel', 'Prüfen-Arbeitsplatz', 'Ein Wert, Beleg, Kandidaten, Tasten; weiter zum nächsten offenen', 'vorhanden → erweitert'],
    ['Erkannte Felder (globale Liste)', 'Schema Studio', 'Schemas mit Typen, Tabellen, Beispielen, Versionen, Tests', 'teilweise; Schemas neu'],
    ['—', 'Datenansichten', 'Strukturierte Daten je Schema, Summen je Währung, Inline-Korrektur', 'neu (Export vorhanden)'],
    ['—', 'Revisionen veröffentlichen', 'Unveränderliche Revisionen, Diff, „unveröffentlichte Änderungen“', 'Datenmodell vorhanden, UI neu'],
    ['Globale Suche', 'Suche + Befehle (Ctrl K)', 'Begründung je Treffer, Fragen mit Beleg oder Enthaltung', 'Suche vorhanden, Antworten neu'],
    ['Einstellungen › Connectoren', 'Connectoren (System)', 'Meine Verbindungen getrennt vom Katalog; Voraussetzungen sichtbar', 'vorhanden'],
    ['Einstellungen (Tabs)', 'Einstellungen mit Kategorien und Geltungsbereich', 'Persönlich / Arbeitsbereich / Administrator gekennzeichnet', 'vorhanden'],
    ['—', 'Automationen', 'Regeln nach der Analyse', 'neu'],
  ];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Konzept & Migration' }]} /><div class="content"><div class="pad doc-txt">
    <div class="ph"><div><h1>Docuvate Next: Konzept</h1><p>Ziel: so wenig menschlicher Aufwand wie möglich pro verlässlich strukturiertem Dokument.</p></div></div>
    <h2>Drei Tätigkeiten, eine Navigation</h2><p><b>Sammeln</b> (Importieren, Connectoren) → <b>Verstehen</b> (Eingang, Prüfen, Editor, Schemas) → <b>Nutzen</b> (Datenansichten, veröffentlichte Revisionen, Export). Die Seitenleiste ordnet das in Arbeitsbereich, Wissen und System; Fachanwendungen kommen als weitere Gruppe dazu, ohne die Shell zu ändern.</p>
    <h2>Wer besitzt welche Information</h2><ul><li>Eingang: alles, was eine Entscheidung braucht. Sonst nirgends Warnhinweise.</li><li>Editor-Ribbon: Befehle. Linker Bereich: Navigation und Struktur. Inspektor: Eigenschaften des ausgewählten Objekts. Statusleiste: nur Ansicht (Darstellung, Seite, Zoom).</li><li>Schema Studio: alles Feldspezifische. Einstellungen: nur Standardwerte.</li><li>Datenansichten: strukturierte Daten. Bibliothek: Dateien.</li></ul>
    <h2>Zustandsmodell</h2><p>Hochgeladen → In Warteschlange → Wird analysiert (echte Stufen: Text, Layout, Klassifikation, Felder, Tabellen) → Teilweise analysiert / Prüfung nötig → Bereit → Veröffentlicht; jederzeit Fehlgeschlagen mit genau einer Wiederholaktion. Derselbe Editor für alle Zustände; laufende Analyse sperrt „Neu analysieren“ mit Begründung, nie die Bearbeitung.</p>
    <h2>Annotationen</h2><p>Farbe = Objekttyp (Feld, Tabelle, Bild, Überschrift, Text). Linienart = Zustand (durchgezogen bestätigt/erkannt, gestrichelt unsicher oder Vorschlag, schraffiert fehlt). Konfidenz steht als Zahl im Etikett, nie als Farbe. Rahmen verdecken keinen Text.</p>
    <h2>Zuordnung alter Bildschirme</h2>
    <div class="panel scroll-x"><table class="grid map"><thead><tr><th>Heute</th><th>Neu</th><th>Was sich ändert</th><th>Stand</th></tr></thead><tbody>${map.map((r) => html`<tr key=${r[1]}><td>${r[0]}</td><td><b>${r[1]}</b></td><td class="t2">${r[2]}</td><td><span class=${'badge ' + (r[3].startsWith('neu') ? 'b-info' : r[3].startsWith('vorhanden') ? 'b-ok' : 'b-warn')}>${r[3]}</span></td></tr>`)}</tbody></table></div>
    <h2>Was im Prototyp simuliert ist</h2><p>Alles mit dem Kennzeichen <${Sim} />: Erkennung im Bereich, Schema aus Beispielen, Testläufe, Qualitätszahlen, Fragen mit Antwort, Bildklassifikation, Verbindungstests. Die Daten sind erfunden.</p>
    <h2>Migration in Docuvate (empfohlene Reihenfolge)</h2><ol>
      <li><b>Shell:</b> Seitenleiste mit Gruppen ersetzt Hauptnavigation + Ribbon-Links; Ordner in die Bibliothek. Kein Datenmodell nötig.</li>
      <li><b>Editor-Rahmen:</b> Ribbon-Tabs Start/Seite/Text/Felder/Tabellen/Bilder/Struktur, Struktur- und Inspektor-Bereich (einklappbar, Breite gespeichert), Statusleiste. Vorhandene Werkzeuge (Zeiger, Text markieren, Bereich, Tabellen-Layout) wandern in die Tabs.</li>
      <li><b>Prüfen-Arbeitsplatz</b> aus der vorhandenen Tastatur-Prüfung; Eingang aus den vorhandenen „offen“-Zählern.</li>
      <li><b>Schema Studio:</b> „Erkannte Felder“ wird Schema v1 je Dokumenttyp; Felder erhalten Typ, Pflicht, Beispiele. Danach Tabellen-Schemas.</li>
      <li><b>Datenansichten + Revisionen:</b> auf den vorhandenen versionierten Daten; Veröffentlichen als bewusste Aktion.</li>
      <li><b>Automationen, Fragen mit Beleg, Schema aus Beispielen</b> zuletzt; sie brauchen neue ML-Bausteine und Messungen.</li></ol>
    <p>Jeder Schritt wird im Browser abgenommen (keine verlorenen Korrekturen, kein Neuladen des Viewers, keine toten Befehle).</p>
  </div></div></${Fragment}>`;
}

/* ---------- app root ---------- */
/* ---------- session ---------- */
function SignIn({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    const problem = await signIn(email.trim(), password);
    setBusy(false);
    if (problem) { setError(problem); return; }
    const session = await getSession();
    if (session) onSignedIn(session); else setError('Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.');
  }
  return html`<main class="signin">
    <form class="signin-card" onSubmit=${submit} aria-labelledby="signin-title">
      <div class="signin-brand"><img src=${BASE + 'favicon.svg'} alt="" class="logo logo-img" /><b>Docuvate</b></div>
      <img class="signin-mascot" src=${BASE + 'mascot/mascot-base/mascot-base-480.webp'} alt="" />
      <h1 id="signin-title">Anmelden</h1>
      <div class="form-row"><label for="signin-email">E-Mail</label><input id="signin-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="form-row"><label for="signin-password">Passwort</label><input id="signin-password" class="input" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      ${error && html`<p class="signin-error" role="alert">${error}</p>`}
      <button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird angemeldet …' : 'Anmelden'}</button>
    </form>
  </main>`;
}

/** Replaces the prototype's sample workspace with the user's data from the API. */
function applyWorkspace(ws) {
  DOCS = ws.docs;
  SCHEMAS = ws.schemas;
  FOLDERS = ws.folders;
  LABELS = ws.labels;
  SMART = [];
  VIEWS = Object.fromEntries(ws.schemas.filter((x) => x.active).map((x) => [x.id, { name: x.name, schema: x.id, icon: x.icon, cols: x.fields.map((f) => f.key) }]));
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
  const [dupSets, setDupSets] = useState(workspace.dupSets);
  const [, setFolderRev] = useState(0);
  const [toast, setToast] = useState(null);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (window.innerWidth < 820) setCollapsed(true); }, []);
  useEffect(() => { if (window.innerWidth < 820) setCollapsed(true); }, [route.join('/')]);
  const open = useMemo(() => openItems(docs), [docs]);
  const reviewQueue = useMemo(() => { const q = []; for (const d of docs) for (const fl of d.fields) if (!d.dupOf && (fl.st === 'missing' || (fl.st === 'extracted' && fl.conf < 0.85))) q.push({ id: d.id + ':' + fl.key, docId: d.id, key: fl.key }); return q; }, []);
  const jobs = useMemo(() => docs.filter((d) => ['uploaded', 'queued', 'processing', 'failed'].includes(d.state)).slice(0, 8).map((d) => ({ id: d.id, title: d.state === 'failed' ? `${d.title}: Analyse fehlgeschlagen` : `${d.title} wird analysiert`, when: d.state === 'failed' ? (d.note || '') : 'läuft', state: d.state === 'failed' ? 'failed' : undefined })), [docs]);
  const showToast = (text, undo) => { setToast({ text, undo, id: uid() }); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }, [toast]);
  const patchDoc = (id, fn) => setDocs((ds) => ds.map((d) => (d.id === id ? fn(d) : d)));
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
    async createLabel(name) {
      try { const t = await Api.createLabel(name); workspace.tags.push(t); LABELS.push(t.name); setFolderRev((r) => r + 1); showToast(`Label „${t.name}“ angelegt.`); }
      catch (e) { showToast('Label nicht angelegt: ' + e.message); }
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
    newSchema(name, icon = 'blocks', from) { const id = 's' + uid(); setSchemas((ss) => [...ss, { id, name, icon, desc: from?.desc || 'Neues Schema', version: 0, active: false, docs: 0, quality: null, fields: from ? from.fields.map((x) => ({ ...x })) : [sf('f1', 'Neues Feld', 'text')], tables: from ? from.tables.map((x) => ({ ...x })) : [], assign: { labels: [], types: [], learned: true, manual: true }, versions: [], dirty: true }]); return id; },
    updateSchema(id, patch) { setSchemas((ss) => ss.map((s) => (s.id === id ? { ...s, ...patch } : s))); },
    activateSchema(id) { setSchemas((ss) => ss.map((s) => (s.id === id ? { ...s, version: s.version + 1, active: true, dirty: false, versions: [{ v: s.version + 1, date: '2026-12-11', who: 'Thomas F.', note: 'Aktiviert im Prototyp', active: true }, ...s.versions.map((v) => ({ ...v, active: false }))] } : s))); showToast('Neue Version aktiviert. Passende Dokumente werden im Hintergrund neu bewertet; Bestätigungen bleiben.'); },
  };
  const user = session.user;
  const S = { theme, collapsed, docs, schemas, open, reviewQueue, jobs, user, dupSets, stats: workspace.stats };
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
  else if (r0 === 'data') screen = html`<${DataViews} key=${r1} sub=${r1} />`;
  else if (r0 === 'schemas' && r1 === 'wizard') screen = html`<${SchemaWizard} />`;
  else if (r0 === 'schemas') screen = html`<${SchemaLibrary} sub=${r1} />`;
  else if (r0 === 'schema') screen = html`<${SchemaEditor} key=${r1} id=${r1} sub=${r2} />`;
  else if (r0 === 'labels') screen = html`<${LabelsScreen} />`;
  else if (r0 === 'connectors') screen = html`<${Connectors} />`;
  else if (r0 === 'settings') screen = html`<${Settings} key=${r1} sub=${r1} />`;
  else if (r0 === 'concept') screen = html`<${Concept} />`;
  else screen = html`<${Overview} />`;
  return html`<${Ctx.Provider} value=${{ S, A, route }}><div class="app"><${Sidebar} /><main class="main">${screen}</main></div>
    ${palette && html`<${Palette} />`}${importOpen && html`<${ImportDrawer} />`}
    ${toast && html`<div class="toast" role="status"><span>${toast.text}</span>${toast.undo ? html`<button class="btn sm" onClick=${() => { toast.undo(); setToast(null); }}>Rückgängig</button>` : null}<button class="icon-btn" aria-label="Schließen" onClick=${() => setToast(null)}><${Icon} n="x" s=${14} /></button></div>`}
  </${Ctx.Provider}>`;
}
{
  const boot = document.getElementById('boot');
  try { createRoot(document.getElementById('root')).render(html`<${Root} />`); if (boot) boot.remove(); }
  catch (err) { if (boot) boot.textContent = 'Prototyp konnte nicht starten: ' + err.message; }
}


