// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What the guided set-up proposes and says, apart from how it is drawn. */
import { plural, showDate } from '../lib/values.js';
import { isRead } from './model.js';

const plan = (more) => ({
  labelSet: null,
  folders: [],
  schemas: [],
  labels: [],
  off: new Set(),
  ...more,
});

/** `starter`: one of STARTERS, for people who have no document at hand. */
export const areaPlan = ({ labelSet, folders, schemas }) =>
  plan({
    labelSet,
    folders,
    schemas: Object.entries(schemas).map(([id, label]) => ({ id, label, documentIds: [] })),
  });
/** For people whose documents fit none of the areas. */
export const emptyPlan = () => plan();
/** A proposal of the API, with the parts it left out. */
export const proposedPlan = (proposal) => plan(proposal);

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The plan with exactly these kinds of documents, `own` being names no template exists for. */
export function withKinds(plan, ids, own, nameOf) {
  const kept = plan.schemas.filter((s) => ids.includes(s.id));
  const added = ids
    .filter((id) => !kept.some((s) => s.id === id))
    .map((id) => ({ id, label: nameOf(id), documentIds: [] }));
  return {
    ...plan,
    schemas: [...kept, ...added],
    labels: own,
    off: new Set([...plan.off].filter((key) => !key.startsWith('schema:'))),
  };
}

/**
 * The plan with these documents at another kind, or at none when `to` is null. A kind that was only
 * there for them goes, so that nothing is created for a wrong guess.
 */
export function moveDocs(plan, ids, to, labelOf) {
  const rest = plan.schemas
    .map((s) => ({ ...s, documentIds: s.documentIds.filter((id) => !ids.includes(id)) }))
    .filter((s, i) => s.id === to || s.documentIds.length || !plan.schemas[i].documentIds.length);
  if (!to) return { ...plan, schemas: rest };
  const at = rest.find((s) => s.id === to) ?? { id: to, label: labelOf(to), documentIds: [] };
  const next = { ...at, documentIds: [...at.documentIds, ...ids] };
  return {
    ...plan,
    schemas: rest.includes(at) ? rest.map((s) => (s === at ? next : s)) : [...rest, next],
    off: new Set([...plan.off].filter((key) => key !== 'schema:' + to)),
  };
}

/** A plan with the proposal for further documents. What has been decided stays. */
export function extended(plan, proposal) {
  const more = proposal.schemas;
  return {
    ...plan,
    labelSet: plan.labelSet ?? proposal.labelSet,
    folders: [...new Set([...plan.folders, ...proposal.folders])],
    schemas: [
      ...plan.schemas.map((s) => ({
        ...s,
        documentIds: [...s.documentIds, ...(more.find((x) => x.id === s.id)?.documentIds ?? [])],
      })),
      ...more.filter((s) => !plan.schemas.some((x) => x.id === s.id)),
    ],
  };
}

/** The same for the same choices, to see whether a plan has been carried out as it is. */
export const mark = (plan) => JSON.stringify({ ...plan, off: [...plan.off].sort() });

/** What is left of a plan once `off` is taken out. A chosen schema always keeps its label. */
export function chosen(plan, set, nameOf) {
  const on = (kind, id) => !plan.off.has(`${kind}:${id}`);
  const all = ownLabels(plan.schemas, nameOf);
  const schemas = all.filter((s) => on('schema', s.id));
  const needed = new Set(schemas.map((s) => s.label));
  const offered = [
    ...(set?.labels.map((l) => l.name) ?? []),
    ...all.map((s) => s.label),
    ...plan.labels,
  ];
  const allLabels = offered.filter((name, i) => offered.findIndex((x) => same(x, name)) === i);
  return {
    schemas,
    needed,
    allLabels,
    labels: allLabels.filter((name) => needed.has(name) || on('label', name)),
    folders: plan.folders.filter((name) => on('folder', name)),
  };
}

/** Marketplace schemas by category, narrowed down by what was typed. */
export function kinds(market, typed) {
  const text = typed.trim().toLowerCase();
  const hit = (s) => !text || `${s.name} ${s.description ?? ''}`.toLowerCase().includes(text);
  return market.categories
    .map((c) => ({
      label: c.label,
      items: market.schemas.filter((s) => s.category === c.id && hit(s)),
    }))
    .filter((c) => c.items.length);
}
/** Whether a typed name is a new kind of document and not one that is on offer already. */
export const isNewKind = (name, market, own) =>
  !!name.trim() && ![...market.schemas.map((s) => s.name), ...own].some((x) => same(x, name));

export const list = (items) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`;

/**
 * Schemas of the workspace a document can get, as `{ id, name, label, fields }`. The first one from
 * a marketplace template has the id of the template, as in a proposal. `labels`: names by id.
 */
export function ownKinds(schemas, labels) {
  const taken = new Set();
  return schemas
    .filter((s) => s.active && s.assign.labelIds.length)
    .map((s) => {
      const id = s.catalog && !taken.has(s.catalog.id) ? s.catalog.id : s.id;
      taken.add(id);
      return {
        id,
        name: s.name,
        label: labels.get(s.assign.labelIds[0]) ?? s.name,
        fields: s.fields.map((f) => ({ ...f, label: f.name })),
      };
    });
}

/** Marketplace templates by category for a dropdown, without those in `ids`. */
export const templateOptions = (market, ids, value = (id) => id) =>
  kinds(market, '').map((c) => ({
    group: c.label,
    options: c.items.filter((s) => !ids.has(s.id)).map((s) => [value(s.id), s.name]),
  }));

/** Marketplace ids of the schemas the workspace has. */
export const adopted = (schemas) => new Set(schemas.map((s) => s.catalog?.id).filter(Boolean));

/** Whether a plan only gives documents to schemas the workspace has, and creates nothing. */
export const onlySorts = (plan, have) =>
  plan.schemas.every((s) => have.has(s.id) && s.documentIds.length) &&
  !plan.labelSet &&
  !plan.labels.length &&
  !plan.folders.length;

/** Read documents nobody has given a label yet, newest first. */
export const unsorted = (docs) =>
  docs.filter((d) => isRead(d) && d.inbox && !d.labelIds.length && !d.dupOf);

/** What is left of an offer without what was declined: new kinds by id, others by document. */
export const stillOpen = (schemas, have, declined) =>
  schemas
    .filter((s) => have.has(s.id) || !declined.includes(s.id))
    .map((s) => ({ ...s, documentIds: s.documentIds.filter((id) => !declined.includes(id)) }))
    .filter((s) => s.documentIds.length);

/** One sentence about the documents of an offer. */
export function offerText(schemas, nameOf, have) {
  const n = schemas.reduce((sum, s) => sum + s.documentIds.length, 0);
  if (schemas.some((s) => have.has(s.id)))
    return `${plural(n, 'Dokument', 'Dokumente')} im Posteingang ${n === 1 ? 'kann' : 'können'} zugeordnet werden.`;
  return schemas.length === 1
    ? `${n} Dokumente sehen nach „${nameOf(schemas[0].id)}“ aus.`
    : `${n} Dokumente passen zu ${schemas.length} neuen Dokumentarten.`;
}

const TELLING = [
  'due',
  'payable',
  'receivable',
  'notice_deadline',
  'term_end',
  'valid_until',
  'deadline',
];

/** The three fields of a schema that say best what it is good for: money and dates first. */
export function highlights(entry) {
  const rank = (f) => (TELLING.includes(f.role) ? 0 : f.required ? 1 : 2);
  return entry.fields
    .map((f, i) => [rank(f), i, f.label])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .slice(0, 3)
    .map(([, , label]) => label);
}

/** The app finds the schema of a document by its label, so no two schemas may share one. */
export function ownLabels(schemas, nameOf) {
  const taken = new Set();
  return schemas.map((s) => {
    const label = taken.has(s.label) ? nameOf(s.id) : s.label;
    taken.add(label);
    return { ...s, label };
  });
}

/** The chosen labels as the API takes them; those of the set bring their colour and description. */
export const labelsOf = (choice, set) =>
  choice.labels.map((name) => {
    const { color, description } = set?.labels.find((l) => l.name === name) ?? {};
    return { name, color: color ?? null, description: description ?? '' };
  });

const SURE = 0.85;

/** The next payment among the read documents, or null. Unsure values are not shown as facts. */
export function nextPayment(docs, entries, today = new Date().toISOString().slice(0, 10)) {
  const keys = (role) =>
    new Set(entries.flatMap((e) => e.fields.filter((f) => f.role === role).map((f) => f.key)));
  const due = keys('due');
  const payable = keys('payable');
  const value = (doc, wanted) =>
    doc.extraction?.fields?.find(
      (f) =>
        f.value && wanted.has(f.key.split(':').at(-1)) && (f.userConfirmed || f.confidence >= SURE)
    )?.value;
  return (
    docs
      .map((doc) => ({ doc, date: value(doc, due), amount: value(doc, payable) }))
      .filter((x) => /^\d{4}-\d\d-\d\d$/.test(x.date ?? '') && x.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  );
}

export const longDate = (iso) => showDate(iso, { day: 'numeric', month: 'long' });
export const title = (filename) => filename.replace(/\.[a-z0-9]{2,5}$/i, '');
