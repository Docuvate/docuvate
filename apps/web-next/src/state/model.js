// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What the screens show, derived from the loaded workspace. Pure functions without any state. */
import {
  FIELD_REVIEW_CONFIDENCE,
  SCHEMA_FIELD_ROLE_LABELS,
  isDateFieldRole,
} from '@docuvate/contracts';

import { today } from '../lib/values.js';

const ROLE_NAME = SCHEMA_FIELD_ROLE_LABELS;

export const activeSchemas = (S) => S.schemas.filter((x) => x.active);
export const schemaOf = (S, d) => S.schemas.find((x) => x.id === d.schema) ?? null;
export const isBusy = (d) => ['uploaded', 'queued', 'processing'].includes(d.state);
export const isRead = (d) => !isBusy(d) && d.state !== 'failed';

const DOCUMENT_VIEW_PATHS = {
  list: 'documents',
  folders: 'folders',
  data: 'data',
  deadlines: 'deadlines',
};
/** Where "Dokumente" leads: the view this person chose last, the list until they choose one. */
export const documentsPath = (settings) =>
  DOCUMENT_VIEW_PATHS[settings?.documentsView] ?? DOCUMENT_VIEW_PATHS.list;

/** Needs a person: missing although required, or read without enough confidence. */
export const needsLook = (f) =>
  (f.st === 'missing' && !f.notPresent) ||
  (f.st === 'extracted' && (f.bad || f.conf < FIELD_REVIEW_CONFIDENCE));

const fieldWithRole = (S, d, roles) => {
  const s = schemaOf(S, d);
  for (const sf of s?.fields ?? []) {
    if (!roles.includes(sf.role)) continue;
    const f = d.fields.find((x) => x.key === sf.key && x.value !== null && !x.bad);
    if (f) return f;
  }
  return null;
};

/** The amount of a document: the field with an amount role, else its first amount. */
export function amountOf(S, d) {
  const f =
    fieldWithRole(S, d, ['payable', 'receivable']) ??
    d.fields.find((x) => x.type === 'currency' && typeof x.value === 'number');
  return f && typeof f.value === 'number' ? { v: f.value, cur: f.cur ?? null, key: f.key } : null;
}

/** Sums per currency; amounts without a currency stay apart under ''. */
export function sums(S, docs) {
  const out = {};
  for (const d of docs) {
    const a = amountOf(S, d);
    if (a) out[a.cur ?? ''] = (out[a.cur ?? ''] ?? 0) + a.v;
  }
  return out;
}

/** Every dated value with a role: due dates, notice deadlines, ends of terms, appointments. */
export function dates(S) {
  const out = [];
  for (const d of S.docs) {
    const s = schemaOf(S, d);
    if (!s || d.dupOf) continue;
    for (const sf of s.fields) {
      if (!isDateFieldRole(sf.role)) continue;
      const f = d.fields.find((x) => x.key === sf.key);
      if (!f || f.value === null || f.bad) continue;
      out.push({
        id: `${d.id}:${f.key}`,
        doc: d,
        key: f.key,
        role: sf.role,
        name: ROLE_NAME[sf.role],
        date: f.value,
        sure: !needsLook(f),
        amount: sf.role === 'due' ? amountOf(S, d) : null,
      });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.doc.title.localeCompare(b.doc.title));
}

/* ---------- folders ---------- */
export const byName = (a, b) =>
  (a.name ?? a.title).localeCompare(b.name ?? b.title, 'de', { numeric: true });
export function folderTree(S, parent = null, depth = 0) {
  return S.folders
    .filter((f) => (f.parentId ?? null) === parent)
    .sort(byName)
    .flatMap((f) => [{ ...f, depth }, ...folderTree(S, f.id, depth + 1)]);
}
export function folderPath(S, id) {
  const names = [];
  for (
    let f = S.folders.find((x) => x.id === id);
    f;
    f = S.folders.find((x) => x.id === f.parentId)
  )
    names.unshift(f.name);
  return names.join(' › ');
}
/** The folder and everything below it. */
export function within(S, id) {
  const ids = [id];
  for (const x of ids) ids.push(...S.folders.filter((f) => f.parentId === x).map((f) => f.id));
  return ids;
}

/* ---------- what this person may do ---------- */
const [EDIT, MANAGE] = [2, 3];
/** Without `S.rights` everyone works with everything (see extensions.js). */
const levelIn = (S, id) => (S.rights ? (S.rights.folders[id]?.level ?? 0) : MANAGE);
/** What somebody may do at all, such as `documents.create`, wherever it is. */
export const can = (S, right) => !S.rights?.may || S.rights.may.includes(right);
/** Change what is in a folder; the top level (null) is open to everyone. */
export const mayFill = (S, id) => id === null || levelIn(S, id) >= EDIT;
/** Rename, move (`folders.edit`) or delete (`folders.delete`) a folder. */
export const mayManage = (S, id, right = 'folders.edit') =>
  can(S, right) && levelIn(S, id) >= MANAGE;
/** Make a folder in this one. The top level (null) has a level of its own. */
export const mayAddFolder = (S, id) =>
  can(S, 'folders.create') && (id === null ? (S.rights?.top ?? MANAGE) >= EDIT : mayFill(S, id));
/** The set-up makes schemas, labels and folders on the top level. */
export const maySetUp = (S) =>
  can(S, 'schemas.create') && can(S, 'labels.create') && mayAddFolder(S, null);
/** Change a document. One in no folder is only seen by people who may change it. */
export const mayEdit = (S, d, right = 'documents.edit') =>
  can(S, right) &&
  (d.folder === 'all' || (S.rights?.documents[d.id] ?? 0) >= EDIT || mayFill(S, d.folder));
/** The rights that open a page of the menu; any one is enough. */
const PAGE_RIGHTS = {
  automations: ['automations.read'],
  agents: ['agents.read'],
  schemas: ['schemas.read'],
  labels: ['labels.read'],
  connectors: ['connectors.read'],
  marketplace: ['schemas.create', 'labels.create', 'automations.create'],
};
export const canOpen = (S, page) =>
  !PAGE_RIGHTS[page] || PAGE_RIGHTS[page].some((right) => can(S, right));
/** Folders a document can be put into. */
export const targets = (S) => folderTree(S).filter((f) => mayFill(S, f.id));

/* ---------- tasks ---------- */
/**
 * Everything a person has to decide, most urgent first: automations and agents, unreadable files,
 * duplicates, unknown kinds of document, then single values (those with a near date first).
 * Documents this person can only see ask nothing.
 */
export function tasks(S) {
  const out = S.serverTasks
    .map((t) => ({
      id: t.id,
      kind: t.kind,
      doc: S.docs.find((d) => d.id === t.documentId) ?? null,
      short: t.kind === 'agent' ? `Ergebnis von ${t.sourceName}` : t.sourceName,
      sub: t.documentTitle ?? t.text,
      task: t,
    }))
    // A task of an extension, such as an approval, may be for someone who only sees the document.
    .filter((t) => !t.doc || t.kind === 'extension' || mayEdit(S, t.doc));
  const values = [];
  for (const d of S.docs) {
    if (!mayEdit(S, d)) continue;
    const add = (kind, short, extra) =>
      out.push({ id: `${d.id}~${kind}`, kind, doc: d, short, sub: d.title, ...extra });
    if (d.state === 'failed') add('failed', 'Konnte nicht gelesen werden');
    else if (d.dupOf) add('dup', 'Doppeltes Dokument?');
    else if (
      isRead(d) &&
      !d.schema &&
      d.inbox &&
      activeSchemas(S).some((x) => x.assign.labelIds.length)
    )
      add('type', 'Welche Dokumentart?');
    if (d.dupOf || !isRead(d)) continue;
    const near = dates({ ...S, docs: [d] }).find((x) => x.date >= today())?.date ?? '9999';
    for (const f of d.fields)
      if (needsLook(f))
        values.push({
          id: `${d.id}~${f.key}`,
          kind: 'value',
          doc: d,
          key: f.key,
          field: f,
          near,
          short: f.st === 'missing' ? `${f.label} fehlt` : `${f.label}?`,
          sub: d.title,
        });
  }
  return [...out, ...values.sort((a, b) => a.near.localeCompare(b.near))];
}

/** One short line about where a document stands. */
export function docStatus(d, openTasks) {
  if (isBusy(d)) return { id: 'running', text: 'Wird gelesen', tone: 'info' };
  if (d.state === 'failed') return { id: 'open', text: 'Nicht lesbar', tone: 'err' };
  const mine = openTasks.filter((t) => t.doc?.id === d.id);
  if (mine.length === 1) return { id: 'open', text: mine[0].short, tone: 'warn' };
  if (mine.length) return { id: 'open', text: `${mine.length} Aufgaben`, tone: 'warn' };
  return d.schema
    ? { id: 'ok', text: 'Vollständig', tone: 'ok' }
    : { id: 'ok', text: 'Abgelegt', tone: 'none' };
}
