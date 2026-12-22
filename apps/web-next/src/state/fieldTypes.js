// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Field types, document states and schema field defaults. */

/* States: uploaded → queued → processing → partial → review → ready → published | failed */
export const STATE = {
  uploaded: { label: 'Hochgeladen', cls: 'b-neutral', dot: 'var(--muted)' },
  queued: { label: 'In Warteschlange', cls: 'b-neutral', dot: 'var(--muted)' },
  processing: { label: 'Wird analysiert', cls: 'b-info', dot: 'var(--info)' },
  partial: { label: 'Teilweise analysiert', cls: 'b-warn', dot: 'var(--warn)' },
  review: { label: 'Prüfung nötig', cls: 'b-acc', dot: 'var(--accent)' },
  ready: { label: 'Bereit', cls: 'b-ok', dot: 'var(--ok)' },
  published: { label: 'Veröffentlicht', cls: 'b-ok', dot: 'var(--ok)' },
  failed: { label: 'Fehlgeschlagen', cls: 'b-err', dot: 'var(--err)' },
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
