// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Automations in words, and the view of a document their rules work on. The rules themselves are
 * shared with the API (@docuvate/contracts). */
import {
  DATE_FIELD_ROLES,
  SCHEMA_FIELD_ROLE_LABELS,
  automationActionValueType,
  automationApplies,
  automationFieldSubject,
  automationOperatorNeedsValue,
  automationParameterOf,
  automationSubjectType,
  automationValueName,
} from '@docuvate/contracts';

import { today, fieldText } from '../lib/values.js';
import { isRead, needsLook, schemaOf } from './model.js';

export const EVENTS = [
  ['read', 'Ein Dokument ist fertig gelesen'],
  ['settled', 'Alle Angaben eines Dokuments sind geklärt'],
  ['near', 'Ein Datum rückt näher'],
];
export const ROLES = DATE_FIELD_ROLES.map((r) => [r, SCHEMA_FIELD_ROLE_LABELS[r]]);

const OPERATOR = {
  schema: { is: 'ist', not: 'ist nicht', none: 'ist noch offen' },
  folder: { is: 'ist', not: 'ist nicht', none: 'ist leer' },
  label: { is: 'ist vergeben', not: 'fehlt' },
  text: { has: 'enthält', is: 'ist genau', some: 'ist vorhanden', none: 'fehlt' },
  currency: { gt: 'ist höher als', lt: 'ist niedriger als', some: 'ist vorhanden', none: 'fehlt' },
  number: { gt: 'ist größer als', lt: 'ist kleiner als', some: 'ist vorhanden', none: 'fehlt' },
  date: {
    soon: 'liegt in höchstens … Tagen',
    past: 'ist vorbei',
    some: 'ist vorhanden',
    none: 'fehlt',
  },
};
export const operatorName = (type, op) => OPERATOR[type]?.[op] ?? '…';

export const ACTIONS = {
  folder: 'In Ordner verschieben',
  label: 'Label vergeben',
  unlabel: 'Label entfernen',
  schema: 'Dokumentart festlegen',
  publish: 'Fassung veröffentlichen',
  mail: 'Mir eine E-Mail schicken',
  send: 'An Konnektor übergeben',
  agent: 'Agenten beauftragen',
  none: 'Nichts weiter tun',
  open: 'Dokument öffnen',
  confirm: 'Wert bestätigen',
  delete: 'Dokument löschen',
  off: 'Automation ausschalten',
};
export const VALUE_TYPES = {
  text: 'Text',
  number: 'Zahl',
  currency: 'Betrag',
  schema: 'Dokumentart',
  folder: 'Ordner',
  label: 'Label',
  connector: 'Konnektor',
  agent: 'Agent',
};

/** What a condition can look at: the document itself, then the fields of every active schema. */
export function subjects(refs) {
  return [
    { id: 'schema', name: 'Dokumentart' },
    { id: 'folder', name: 'Ordner' },
    { id: 'label', name: 'Label' },
    { id: 'title', name: 'Titel' },
    { id: 'amount', name: 'Betrag' },
    ...refs.schemas.flatMap((s) =>
      s.fields.map((f) => ({ id: `f:${s.id}:${f.key}`, name: f.label, group: s.name }))
    ),
  ];
}

function valueText(def, type, value, refs) {
  const p = automationParameterOf(def, value);
  return p ? `{${p.name}}` : (automationValueName(type, value, refs) ?? 'gelöscht');
}

export function describeEvent(def, e, refs) {
  if (e.id !== 'near') return EVENTS.find(([id]) => id === e.id)[1];
  const role = e.role ? SCHEMA_FIELD_ROLE_LABELS[e.role] : '…';
  return `„${role}“ ist in höchstens ${valueText(def, 'number', e.days, refs)} Tagen`;
}

export function describeCondition(def, c, refs) {
  const type = automationSubjectType(c.subject, refs);
  if (!type) return c.subject ? 'Ein Feld, das es nicht mehr gibt' : '…';
  const field = automationFieldSubject(c.subject);
  const s = subjects(refs).find((x) => x.id === c.subject);
  const name = field ? `${s.name} (${s.group})` : s.name;
  const op = operatorName(type, c.operator);
  if (!automationOperatorNeedsValue(c.operator)) return `${name} ${op}`;
  const value = valueText(def, type === 'date' ? 'number' : type, c.value, refs);
  if (c.operator === 'soon') return `${name} ${op.replace('…', value)}`;
  return type === 'label' ? `Label ${value} ${op}` : `${name} ${op} ${value}`;
}

export function describeAction(def, x, refs) {
  const type = automationActionValueType(x.id);
  const target = type ? ': ' + valueText(def, type, x.value, refs) : '';
  const what = x.id === 'send' ? (x.payload === 'csv' ? ', Daten als CSV' : ', Originaldatei') : '';
  const field = x.id === 'confirm' && subjects(refs).find((s) => s.id === x.field);
  return ACTIONS[x.id] + target + what + (field ? ': ' + field.name : '');
}

/** The document as the shared rules see it. */
export function factsOf(S, d) {
  const schema = schemaOf(S, d);
  const role = new Map(schema?.fields.map((f) => [f.key, f.role]));
  return {
    id: d.id,
    title: d.title,
    schemaId: d.schema,
    schemaName: schema?.name ?? null,
    folderId: d.folder === 'all' ? null : d.folder,
    labelIds: d.labelIds,
    settled: !!schema && !d.fields.some(needsLook),
    fields: d.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type === 'decimal' ? 'number' : f.type,
      text: fieldText(f),
      date: f.type === 'date' && !f.bad ? f.value : null,
      numeric: typeof f.value === 'number' ? f.value : null,
      currency: f.cur ?? null,
      role: role.get(f.key) ?? null,
      confirmed: f.st === 'confirmed',
    })),
  };
}

/** Documents the automation would apply to today. */
export const matching = (S, def) =>
  S.docs.filter((d) => isRead(d) && !d.dupOf && automationApplies(def, factsOf(S, d), today()));
