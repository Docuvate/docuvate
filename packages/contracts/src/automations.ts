// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Automations: event → conditions → actions and/or a question. The rules below are pure, so the API
 * (which runs them) and the web app (which explains them while they are edited) share one meaning.
 */
import { type DateFieldRole, SCHEMA_FIELD_ROLE_LABELS } from './field-roles.js';

export const AUTOMATION_EVENTS = ['read', 'settled', 'near'] as const;
/** An event or action that an extension brings (docs/extensions.md). */
export type AutomationExtensionId = `x:${string}`;
export const isAutomationExtensionId = (id: string): id is AutomationExtensionId =>
  id.startsWith('x:');
export type AutomationEventId = (typeof AUTOMATION_EVENTS)[number] | AutomationExtensionId;

export const AUTOMATION_OPERATORS = [
  'is',
  'not',
  'none',
  'some',
  'has',
  'gt',
  'lt',
  'soon',
  'past',
] as const;
export type AutomationOperator = (typeof AUTOMATION_OPERATORS)[number];

/** Done by Docuvate itself; also allowed as the effect of an answer. */
export const AUTOMATION_ACTIONS = [
  'folder',
  'label',
  'unlabel',
  'schema',
  'publish',
  'mail',
  'send',
  'agent',
  /** Without a person only after a date of an extension has passed, see `automationProblem`. */
  'delete',
] as const;
/** Only a person can decide these, so they exist for answers only. */
export const AUTOMATION_ANSWER_ACTIONS = ['none', 'open', 'confirm', 'off'] as const;
export type AutomationActionId = (typeof AUTOMATION_ACTIONS)[number] | AutomationExtensionId;
export type AutomationAnswerActionId =
  AutomationActionId | (typeof AUTOMATION_ANSWER_ACTIONS)[number];

export const AUTOMATION_VALUE_TYPES = [
  'text',
  'number',
  'currency',
  'schema',
  'folder',
  'label',
  'connector',
  'agent',
] as const;
export type AutomationValueType = (typeof AUTOMATION_VALUE_TYPES)[number];

export interface AutomationMoney {
  amount: number;
  /** ISO 4217. Amounts in different currencies are never compared. */
  currency: string;
}
/** A fixed value, or `p:<id>` for a parameter of the automation. */
export type AutomationValue = string | number | AutomationMoney | null;

export interface AutomationText {
  de: string;
  en: string;
}
export interface AutomationParameter {
  id: string;
  name: string;
  type: AutomationValueType;
  value: AutomationValue;
}
export interface AutomationEvent {
  id: AutomationEventId;
  /** `near`: which date, and at most how many days ahead. Of an extension: how many days later. */
  role?: DateFieldRole | null;
  days?: AutomationValue;
}
export interface AutomationCondition {
  /** schema, folder, label, title, amount, or `f:<schemaId>:<fieldKey>`. */
  subject: string;
  operator: AutomationOperator;
  value: AutomationValue;
}
export interface AutomationAction {
  id: AutomationActionId;
  value: AutomationValue;
  /** `send`: the original file or the document's values as CSV. */
  payload?: 'file' | 'csv';
  /** `agent`: what the agent is asked to do. */
  order?: string;
  /** Of an extension: the chosen option id per field of the action. */
  options?: Record<string, string>;
}
export interface AutomationAnswer extends Omit<AutomationAction, 'id'> {
  id: AutomationAnswerActionId;
  label: AutomationText;
  /** `confirm`: subject of the field the answer confirms. */
  field?: string | null;
}
export interface AutomationDefinition {
  parameters: AutomationParameter[];
  events: AutomationEvent[];
  mode: 'all' | 'any';
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  question: { text: AutomationText; answers: AutomationAnswer[] } | null;
}

export const EMPTY_AUTOMATION: AutomationDefinition = {
  parameters: [],
  events: [],
  mode: 'all',
  conditions: [],
  actions: [],
  question: null,
};

/** Symbols a person can pick; Lucide names. */
export const AUTOMATION_ICONS = [
  'workflow',
  'folder',
  'tag',
  'bell',
  'mail',
  'send',
  'calendar-clock',
  'list-checks',
  'euro',
  'inbox',
  'archive',
  'sparkles',
  'shield',
  'file-text',
  'receipt',
  'house',
  'car',
  'briefcase',
] as const;

export const AUTOMATION_LIMITS = {
  perOwner: 50,
  nameMax: 80,
  textMax: 500,
  parameters: 12,
  events: 4,
  conditions: 12,
  actions: 8,
  answers: 5,
} as const;

/* ---------- what is on a document ---------- */
export interface AutomationFieldFact {
  key: string;
  label: string;
  type: 'text' | 'date' | 'number' | 'currency';
  text: string;
  date: string | null;
  numeric: number | null;
  currency: string | null;
  role: string | null;
  confirmed: boolean;
}
export interface AutomationDocumentFacts {
  id: string;
  title: string;
  schemaId: string | null;
  schemaName: string | null;
  folderId: string | null;
  labelIds: string[];
  fields: AutomationFieldFact[];
  /** Nothing is missing or uncertain any more. */
  settled: boolean;
  /** Day (ISO) on which an event of an extension happens to this document, by event id. */
  extensionDates?: Record<string, string>;
}

/** Something to choose for an action of an extension, such as a person. */
export interface AutomationActionField {
  key: string;
  name: string;
  required: boolean;
  options: { id: string; name: string }[];
}

/** Names of everything a value can point to; a missing id means it was deleted. */
export interface AutomationReferences {
  schemas: { id: string; name: string; fields: { key: string; label: string; type: string }[] }[];
  folders: { id: string; name: string }[];
  labels: { id: string; name: string }[];
  connectors: { id: string; name: string }[];
  agents: { id: string; name: string; enabled: boolean }[];
  /** What an extension adds; absent without one. */
  extension?: {
    events: { id: AutomationExtensionId; name: string }[];
    actions: {
      id: AutomationExtensionId;
      name: string;
      valueType: AutomationValueType | null;
      fields?: AutomationActionField[];
    }[];
  };
}

const isParameter = (v: AutomationValue | undefined): v is string =>
  typeof v === 'string' && v.startsWith('p:');

export function automationParameterOf(
  def: AutomationDefinition,
  value: AutomationValue | undefined
): AutomationParameter | undefined {
  return isParameter(value) ? def.parameters.find((p) => p.id === value.slice(2)) : undefined;
}

export function automationValueOf(
  def: AutomationDefinition,
  value: AutomationValue | undefined
): AutomationValue {
  if (isParameter(value)) return automationParameterOf(def, value)?.value ?? null;
  return value ?? null;
}

const isMoney = (v: AutomationValue): v is AutomationMoney => typeof v === 'object' && v !== null;
const isBlank = (v: AutomationValue): boolean =>
  v === null || v === '' || (isMoney(v) && !(Number.isFinite(v.amount) && v.currency));

const daysUntil = (iso: string, today: string): number =>
  Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

export function automationFieldSubject(
  subject: string
): { schemaId: string; key: string } | undefined {
  const m = /^f:([^:]+):(.+)$/.exec(subject);
  return m?.[1] && m[2] ? { schemaId: m[1], key: m[2] } : undefined;
}

const NEEDS_NO_VALUE: readonly AutomationOperator[] = ['none', 'some', 'past'];
export const automationOperatorNeedsValue = (op: AutomationOperator): boolean =>
  !NEEDS_NO_VALUE.includes(op);

/** Operators per kind of value. */
export const AUTOMATION_OPERATORS_BY_TYPE: Record<string, readonly AutomationOperator[]> = {
  schema: ['is', 'not', 'none'],
  folder: ['is', 'not', 'none'],
  label: ['is', 'not'],
  text: ['has', 'is', 'some', 'none'],
  currency: ['gt', 'lt', 'some', 'none'],
  number: ['gt', 'lt', 'some', 'none'],
  date: ['soon', 'past', 'some', 'none'],
};

/** The kind of value a condition looks at, or undefined when the field no longer exists. */
export function automationSubjectType(
  subject: string,
  refs: Pick<AutomationReferences, 'schemas'>
): string | undefined {
  if (subject === 'schema' || subject === 'folder' || subject === 'label') return subject;
  if (subject === 'title') return 'text';
  if (subject === 'amount') return 'currency';
  const f = automationFieldSubject(subject);
  return refs.schemas.find((s) => s.id === f?.schemaId)?.fields.find((x) => x.key === f?.key)?.type;
}

/** The amount of a document: the first field with an amount role, else its first money value. */
function amountOf(doc: AutomationDocumentFacts): AutomationFieldFact | undefined {
  const money = doc.fields.filter((f) => f.type === 'currency' && f.numeric !== null);
  return money.find((f) => f.role === 'payable' || f.role === 'receivable') ?? money[0];
}

const lower = (v: unknown): string => String(v).trim().toLowerCase();

function conditionHolds(
  def: AutomationDefinition,
  c: AutomationCondition,
  doc: AutomationDocumentFacts,
  today: string
): boolean {
  const wanted = automationValueOf(def, c.value);
  if (automationOperatorNeedsValue(c.operator) && isBlank(wanted)) return false;
  if (c.subject === 'label') {
    return doc.labelIds.includes(String(wanted)) === (c.operator === 'is');
  }
  if (c.subject === 'schema' || c.subject === 'folder') {
    const has = c.subject === 'schema' ? doc.schemaId : doc.folderId;
    if (c.operator === 'none') return has === null;
    return (has === wanted) === (c.operator === 'is');
  }
  if (c.subject === 'title') return textHolds(doc.title, c.operator, wanted);
  let fact: AutomationFieldFact | undefined;
  if (c.subject === 'amount') fact = amountOf(doc);
  else {
    const f = automationFieldSubject(c.subject);
    // The field belongs to another kind of document: the condition says nothing about this one.
    if (!f || f.schemaId !== doc.schemaId) return false;
    fact = doc.fields.find((x) => x.key === f.key);
  }
  if (c.operator === 'none') return !fact?.text;
  if (!fact?.text) return false;
  if (c.operator === 'some') return true;
  if (fact.type === 'date') {
    if (!fact.date) return false;
    const n = daysUntil(fact.date, today);
    return c.operator === 'past' ? n < 0 : n >= 0 && n <= Number(wanted);
  }
  if (fact.type === 'text') return textHolds(fact.text, c.operator, wanted);
  if (fact.numeric === null) return false;
  const limit = isMoney(wanted) ? wanted.amount : Number(wanted);
  if (fact.type === 'currency' && (!isMoney(wanted) || wanted.currency !== fact.currency)) {
    return false;
  }
  return c.operator === 'gt' ? fact.numeric > limit : fact.numeric < limit;
}

function textHolds(text: string, op: AutomationOperator, wanted: AutomationValue): boolean {
  if (op === 'none') return !text.trim();
  if (op === 'some') return !!text.trim();
  return op === 'has' ? lower(text).includes(lower(wanted)) : lower(text) === lower(wanted);
}

function eventHappened(
  def: AutomationDefinition,
  e: AutomationEvent,
  doc: AutomationDocumentFacts,
  today: string
): boolean {
  if (e.id === 'read') return true;
  if (e.id === 'settled') return doc.schemaId !== null && doc.settled;
  if (isAutomationExtensionId(e.id)) {
    const date = doc.extensionDates?.[e.id];
    return !!date && daysUntil(date, today) + Number(automationValueOf(def, e.days) ?? 0) <= 0;
  }
  const days = Number(automationValueOf(def, e.days) ?? Number.NaN);
  return doc.fields.some((f) => {
    if (f.role !== e.role || !f.date) return false;
    const n = daysUntil(f.date, today);
    return n >= 0 && n <= days;
  });
}

/** Does the automation apply to this document (whose analysis is finished) today? */
export function automationApplies(
  def: AutomationDefinition,
  doc: AutomationDocumentFacts,
  today: string
): boolean {
  if (!def.events.some((e) => eventHappened(def, e, doc, today))) return false;
  if (def.conditions.length === 0) return true;
  const holds = (c: AutomationCondition) => conditionHolds(def, c, doc, today);
  return def.mode === 'any' ? def.conditions.some(holds) : def.conditions.every(holds);
}

export const automationText = (t: AutomationText | undefined, locale: string): string =>
  (locale === 'en' && t?.en.trim() ? t.en : (t?.de ?? '')).trim();

/** Name of the thing a value points to; undefined when it no longer exists. */
export function automationValueName(
  type: AutomationValueType,
  value: AutomationValue,
  refs: AutomationReferences
): string | undefined {
  if (isBlank(value)) return '…';
  const byId = {
    schema: 'schemas',
    folder: 'folders',
    label: 'labels',
    connector: 'connectors',
    agent: 'agents',
  } as const;
  if (type in byId) {
    return refs[byId[type as keyof typeof byId]].find((x) => x.id === value)?.name;
  }
  if (isMoney(value)) {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency: value.currency }).format(
      value.amount
    );
  }
  return typeof value === 'number' ? new Intl.NumberFormat('de-DE').format(value) : String(value);
}

/** Replaces {Dokument}, {Dokumentart}, {Betrag}, parameters and field names of the document. */
export function fillAutomationText(
  text: string,
  def: AutomationDefinition,
  doc: AutomationDocumentFacts,
  refs: AutomationReferences
): string {
  return text.replace(/\{([^{}]+)\}/g, (all, raw: string) => {
    const name = raw.trim();
    const parameter = def.parameters.find((p) => p.name.trim() === name);
    if (parameter) return automationValueName(parameter.type, parameter.value, refs) ?? '…';
    if (name === 'Dokument') return doc.title;
    if (name === 'Dokumentart') return doc.schemaName ?? 'ohne Dokumentart';
    if (name === 'Betrag') return amountOf(doc)?.text ?? '…';
    const field = doc.fields.find((f) => f.label === name);
    return field ? field.text || '…' : all;
  });
}

const ACTION_VALUE: Partial<Record<AutomationAnswerActionId, AutomationValueType>> = {
  folder: 'folder',
  label: 'label',
  unlabel: 'label',
  schema: 'schema',
  send: 'connector',
  agent: 'agent',
};
export const automationActionValueType = (
  id: AutomationAnswerActionId,
  refs: Pick<AutomationReferences, 'extension'>
): AutomationValueType | undefined =>
  isAutomationExtensionId(id)
    ? (refs.extension?.actions.find((a) => a.id === id)?.valueType ?? undefined)
    : ACTION_VALUE[id];

/** What else has to be chosen for an action of an extension. */
export const automationActionFields = (
  id: AutomationAnswerActionId,
  refs: Pick<AutomationReferences, 'extension'>
): AutomationActionField[] => refs.extension?.actions.find((a) => a.id === id)?.fields ?? [];

/** Deleting without asking needs a reason in time: every event has to be a date of an extension. */
export const automationMayDelete = (def: Pick<AutomationDefinition, 'events'>): boolean =>
  def.events.length > 0 && def.events.every((e) => isAutomationExtensionId(e.id));

/** Placeholders a question or an order may use. */
export const automationPlaceholders = (
  def: AutomationDefinition,
  refs: Pick<AutomationReferences, 'schemas'>
): string[] => [
  ...new Set([
    'Dokument',
    'Dokumentart',
    'Betrag',
    ...def.parameters.map((p) => p.name.trim()).filter(Boolean),
    ...refs.schemas.flatMap((s) => s.fields.map((f) => f.label)),
  ]),
];

/** The first thing that keeps the automation from running, in words a person can act on. */
export function automationProblem(
  def: AutomationDefinition,
  refs: AutomationReferences
): string | null {
  const names = def.parameters.map((p) => p.name.trim().toLowerCase());
  if (names.some((n) => !n)) return 'Ein Parameter hat noch keinen Namen.';
  if (new Set(names).size < names.length) return 'Zwei Parameter heißen gleich.';
  if (!def.events.length) return 'Unter „Wenn“ fehlt ein Ereignis.';
  const bad = (type: AutomationValueType, value: AutomationValue | undefined, what: string) => {
    const p = automationParameterOf(def, value);
    if (isParameter(value) && !p) return `${what}: Der Parameter wurde gelöscht.`;
    if (p && isBlank(p.value)) return `Der Parameter „${p.name}“ braucht noch einen Wert.`;
    const v = automationValueOf(def, value);
    if (isBlank(v)) return `${what}: Bitte einen Wert wählen.`;
    if (type === 'number' && !Number.isFinite(Number(v))) return `${what}: Das ist keine Zahl.`;
    if (type === 'currency' && !isMoney(v)) return `${what}: Bitte Betrag und Währung angeben.`;
    if (automationValueName(type, v, refs) === undefined) {
      return `${p ? `Der Parameter „${p.name}“` : what} zeigt auf etwas, das es nicht mehr gibt.`;
    }
    return null;
  };
  for (const e of def.events) {
    if (isAutomationExtensionId(e.id)) {
      if (!refs.extension?.events.some((x) => x.id === e.id)) {
        return 'Unter „Wenn“ steht ein Ereignis, das es nicht mehr gibt.';
      }
      if (isBlank(e.days ?? null)) continue;
      const b = bad('number', e.days, 'Anzahl der Tage');
      if (b) return b;
      if (Number(automationValueOf(def, e.days)) < 0) {
        return 'Anzahl der Tage: Bitte null oder mehr.';
      }
      continue;
    }
    if (e.id !== 'near') continue;
    if (!e.role) return 'Unter „Wenn“ fehlt, welches Datum gemeint ist.';
    const b = bad('number', e.days, 'Anzahl der Tage');
    if (b) return b;
  }
  for (const c of def.conditions) {
    if (!c.subject) return 'Eine Bedingung ist noch leer.';
    const type = automationSubjectType(c.subject, refs);
    if (!type) return 'Eine Bedingung nutzt ein Feld, das es nicht mehr gibt.';
    if (!AUTOMATION_OPERATORS_BY_TYPE[type]?.includes(c.operator)) {
      return 'Eine Bedingung vergleicht einen Wert auf eine Art, die nicht zu ihm passt.';
    }
    if (!automationOperatorNeedsValue(c.operator)) continue;
    const b = bad(type === 'date' ? 'number' : (type as AutomationValueType), c.value, 'Bedingung');
    if (b) return b;
  }
  const act = (x: AutomationAction | AutomationAnswer, where: string): string | null => {
    if (isAutomationExtensionId(x.id) && !refs.extension?.actions.some((a) => a.id === x.id)) {
      return `${where}: Diese Aktion gibt es nicht mehr.`;
    }
    const type = automationActionValueType(x.id, refs);
    const b = type ? bad(type, x.value, where) : null;
    if (b) return b;
    for (const f of automationActionFields(x.id, refs)) {
      const chosen = x.options?.[f.key];
      if (!chosen) {
        if (f.required) return `${where}: Bitte „${f.name}“ wählen.`;
      } else if (!f.options.some((o) => o.id === chosen)) {
        return `${where}: „${f.name}“ zeigt auf etwas, das es nicht mehr gibt.`;
      }
    }
    if (x.id === 'agent') {
      const agent = refs.agents.find((a) => a.id === automationValueOf(def, x.value));
      if (!agent?.enabled) return `${where}: Der Agent ist ausgeschaltet.`;
      if (!x.order?.trim()) return `${where}: Es fehlt, was der Agent tun soll.`;
    }
    if (x.id === 'confirm' && !('field' in x && x.field && automationSubjectType(x.field, refs))) {
      return `${where}: Bitte ein Feld wählen.`;
    }
    return null;
  };
  for (const x of def.actions) {
    const b = act(x, 'Dann');
    if (b) return b;
  }
  const deletes = def.actions.findIndex((x) => x.id === 'delete');
  if (deletes >= 0) {
    if (!automationMayDelete(def)) {
      return 'Löschen ohne Rückfrage geht nur nach einem Datum. Stellen Sie sonst eine Frage.';
    }
    if (def.question || deletes < def.actions.length - 1) {
      return 'Nach dem Löschen kann nichts mehr folgen.';
    }
  }
  if (def.question) {
    if (!def.question.text.de.trim()) return 'Die Frage hat noch keinen deutschen Text.';
    const known = automationPlaceholders(def, refs);
    const unknown = [def.question.text.de, def.question.text.en]
      .flatMap((t) => [...t.matchAll(/\{([^{}]+)\}/g)].map((m) => (m[1] ?? '').trim()))
      .find((n) => !known.includes(n));
    if (unknown) return `Den Platzhalter {${unknown}} gibt es nicht.`;
    if (!def.question.answers.length) return 'Die Frage braucht mindestens eine Antwort.';
    for (const x of def.question.answers) {
      if (!x.label.de.trim()) return 'Eine Antwort hat noch keinen deutschen Text.';
      const b = act(x, `Antwort „${x.label.de.trim()}“`);
      if (b) return b;
    }
  }
  return def.actions.length || def.question
    ? null
    : 'Legen Sie unter „Dann“ eine Aktion an oder stellen Sie eine Frage.';
}

export const automationRoleLabel = (role: DateFieldRole): string => SCHEMA_FIELD_ROLE_LABELS[role];

/* ---------- API ---------- */
export interface AutomationOrigin {
  id: string;
  version: number;
}
export interface AutomationDto {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  definition: AutomationDefinition;
  /** The template in the marketplace it was copied from, and which version of it. */
  catalog: AutomationOrigin | null;
  /** Why it cannot run right now; null when it can. */
  problem: string | null;
  /** Questions waiting for an answer. */
  waiting: number;
  runs: number;
  createdAt: string;
  updatedAt: string;
}
export interface SaveAutomationRequest {
  name?: string;
  icon?: string;
  enabled?: boolean;
  definition?: AutomationDefinition;
  /** Set when a copy is made of a template, or when a newer version of it is taken over. */
  catalog?: AutomationOrigin;
}

export type AutomationRunStatus = 'running' | 'done' | 'waiting' | 'answered' | 'failed';
export interface AutomationRunDto {
  id: string;
  automationId: string;
  documentId: string;
  documentTitle: string;
  status: AutomationRunStatus;
  /** What happened, one line per step. */
  steps: string[];
  createdAt: string;
}
/** Something a person has to decide: a question of an automation, the result of an agent, or a task of
 * an extension. */
export interface OpenTaskDto {
  id: string;
  kind: 'automation' | 'agent' | 'extension';
  sourceId: string;
  sourceName: string;
  documentId: string | null;
  documentTitle: string | null;
  /** The question, or what the agent was asked to do. */
  text: string;
  /** Agent: its result. Extension: what the person should know, such as who asks. */
  result: string | null;
  /** `note`: the answer needs a reason in the person's own words. */
  answers: { label: string; action: AutomationAnswerActionId; note?: boolean }[];
  createdAt: string;
}

/* ---------- agents ---------- */
/** read: search and answer. suggest: results wait for approval. act: may file and label itself. */
export const AGENT_RIGHTS = ['read', 'suggest', 'act'] as const;
export type AgentRights = (typeof AGENT_RIGHTS)[number];
export const AGENT_SCOPES = ['all', 'folder', 'label'] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];
export interface AgentDto {
  id: string;
  name: string;
  enabled: boolean;
  rights: AgentRights;
  /** `folder` or `label` without an id: the target was deleted, the agent sees nothing. */
  scope: AgentScope;
  folderId: string | null;
  labelId: string | null;
  tokenPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}
export interface SaveAgentRequest {
  name?: string;
  enabled?: boolean;
  rights?: AgentRights;
  scope?: AgentScope;
  folderId?: string | null;
  labelId?: string | null;
}
export type AgentJobStatus = 'open' | 'review' | 'done' | 'rejected' | 'failed';
export interface AgentJobDto {
  id: string;
  agentId: string;
  documentId: string | null;
  documentTitle: string | null;
  order: string;
  automationId: string | null;
  status: AgentJobStatus;
  result: string | null;
  createdAt: string;
  finishedAt: string | null;
}
export const AGENT_LIMITS = {
  perOwner: 10,
  nameMax: 80,
  orderMax: 2000,
  resultMax: 20_000,
} as const;
