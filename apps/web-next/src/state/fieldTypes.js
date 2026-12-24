// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Field types, document states and schema field defaults. */

/* States: uploaded → queued → processing → partial → review → ready → published | failed */
export const STATE = {
  uploaded: { label: 'Hochgeladen', cls: 'b-neutral', dot: 'var(--dv-color-text-subtle)' },
  queued: { label: 'In Warteschlange', cls: 'b-neutral', dot: 'var(--dv-color-text-subtle)' },
  processing: { label: 'Wird analysiert', cls: 'b-info', dot: 'var(--dv-color-inbox)' },
  partial: { label: 'Teilweise analysiert', cls: 'b-warn', dot: 'var(--dv-color-warn)' },
  review: { label: 'Mit Aufgaben', cls: 'b-acc', dot: 'var(--dv-color-accent-fill)' },
  ready: { label: 'Bereit', cls: 'b-ok', dot: 'var(--dv-color-ok)' },
  published: { label: 'Veröffentlicht', cls: 'b-ok', dot: 'var(--dv-color-ok)' },
  failed: { label: 'Fehlgeschlagen', cls: 'b-err', dot: 'var(--dv-color-error-text)' },
};

export const STAGES = ['Upload', 'Text', 'Layout', 'Klassifikation', 'Felder', 'Tabellen'];

export const FIELD_TYPES = [
  { id: 'text', label: 'Text', icon: 'type' },
  { id: 'integer', label: 'Ganzzahl', icon: 'hash' },
  { id: 'decimal', label: 'Dezimalzahl', icon: 'sigma' },
  { id: 'date', label: 'Datum', icon: 'calendar' },
  { id: 'daterange', label: 'Zeitraum', icon: 'calendar-range' },
  { id: 'boolean', label: 'Ja/Nein', icon: 'toggle-left' },
  { id: 'enum', label: 'Auswahl', icon: 'list' },
  { id: 'currency', label: 'Geldbetrag', icon: 'euro' },
  { id: 'quantity', label: 'Menge + Einheit', icon: 'gauge' },
  { id: 'person', label: 'Person', icon: 'user' },
  { id: 'org', label: 'Organisation', icon: 'building-2' },
  { id: 'address', label: 'Adresse', icon: 'map-pin' },
  { id: 'bank', label: 'Bankverbindung', icon: 'landmark' },
  { id: 'ref', label: 'Referenz-ID', icon: 'fingerprint' },
];

export const typeOf = (id) => FIELD_TYPES.find((t) => t.id === id) || FIELD_TYPES[0];

export const sf = (id, name, type, req = false, extra = {}) => ({
  id,
  name,
  key: id,
  type,
  required: req,
  card: 'one',
  desc: '',
  pos: [],
  neg: [],
  norm: '',
  valid: '',
  policy: 'review-below',
  threshold: 0.85,
  evidence: true,
  ...extra,
});
