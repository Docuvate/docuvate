// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Creates what a person agreed to in the guided set-up, and takes it back. */
import { freeName } from '../lib/values.js';
import { catalogFrom, catalogRef, loadMarketplace } from '../screens/marketplace.js';
import { labelsOf, offerText, stillOpen } from '../state/setup.js';
import { SCHEMA_ICONS } from '../state/workspace.js';
import * as Api from './actions.js';
import { api } from './client.js';
import { toDraft } from './workspace.js';

/** What a set-up has created itself, so that exactly this can be taken back. */
export const record = () => ({
  before: null,
  schemas: [],
  tags: [],
  folders: [],
  assigned: [],
  inbox: [],
});

/** Safe to repeat: what is gone already is no error. */
export async function undoSetup(made) {
  const gone = (e) => {
    if (e.status !== 404) throw e;
  };
  for (const [doc, tag] of made.assigned) await Api.removeLabel(doc, tag).catch(gone);
  for (const id of made.schemas) await Api.deleteSchema(id).catch(gone);
  for (const id of made.tags) await Api.deleteLabel(id).catch(gone);
  for (const id of made.folders) await Api.deleteFolder(id).catch(gone);
  // A label had taken these documents out of the inbox.
  for (const [doc, tag] of made.inbox) await Api.addLabel(doc, tag).catch(gone);
}

/** A person gives documents a label, which takes them out of the inbox. */
async function assign(documentIds, tagId, made) {
  for (const doc of documentIds) {
    const inbox = (await api('/documents/' + doc)).tags.find((t) => t.isInbox);
    if (inbox) made.inbox.push([doc, inbox.id]);
    await Api.addLabel(doc, tagId);
    made.assigned.push([doc, tagId]);
  }
}
/** Documents are read by the active version, so its label counts, not the one of a draft. */
const labelOf = (dto) =>
  (dto.versions.find((v) => v.version === dto.activeVersion)?.definition ?? dto.draft).labelIds[0];

/** Safe to repeat: what exists already is left alone. `made` notes what is new. */
export async function applySetup(choice, set, market, made) {
  const [folders, schemas, tags] = await Promise.all([
    Api.listFolders(),
    api('/extraction-schemas'),
    Api.listTags(),
  ]);
  made.before ??= new Set(tags.items.map((t) => t.id));
  for (const name of choice.folders)
    if (!folders.items.some((f) => !f.parentId && f.name === name))
      made.folders.push((await Api.createFolder(name, null)).id);
  const shipped = choice.labels.filter((name) => set?.labels.some((l) => l.name === name));
  // An empty list would adopt the whole set.
  if (shipped.length) await Api.adoptLabelSet(set.id, shipped);
  const labels = choice.labels.length
    ? (await api('/setup/labels', { method: 'POST', body: { labels: labelsOf(choice, set) } }))
        .items
    : [];
  made.tags = labels.map((t) => t.id).filter((id) => !made.before.has(id));
  const taken = schemas.items.map((s) => s.name);
  for (const { id, label, documentIds } of choice.schemas) {
    const known = schemas.items.find((s) => s.catalog?.id === id || s.id === id);
    const tagId = labels[choice.labels.indexOf(label)].id;
    if (known) {
      await assign(documentIds, labelOf(known) ?? tagId, made);
      continue;
    }
    const entry = market.schemas.find((x) => x.id === id);
    const name = freeName(entry.name, taken);
    taken.push(name);
    const schema = await Api.createSchema({
      name,
      icon: SCHEMA_ICONS.includes(entry.icon) ? entry.icon : 'file-text',
      description: entry.description,
      draft: toDraft({ ...catalogFrom(entry), assign: { labelIds: [tagId] } }),
      catalog: catalogRef(entry),
    });
    made.schemas.push(schema.id);
    await Api.publishSchema(schema.id);
    await assign(documentIds, tagId, made);
  }
}

/**
 * Carries out what a person chose in the list of unsorted documents (`sortPlan`). `made` notes what
 * has been done, also when a later step fails.
 */
export async function sortDocuments({ schemas, kinds, file }, have, made) {
  for (const { id, documentIds } of schemas)
    await assign(documentIds, labelOf(have.find((s) => s.id === id).api), made);
  if (kinds.length) {
    const market = await loadMarketplace();
    const named = kinds.map((k) => ({
      ...k,
      label: market.schemas.find((x) => x.id === k.id).name,
    }));
    const choice = { schemas: named, labels: named.map((k) => k.label), folders: [] };
    await applySetup(choice, null, market, made);
  }
  for (const [doc, inbox] of file) {
    await Api.removeLabel(doc, inbox);
    made.inbox.push([doc, inbox]);
  }
}

const declinedKey = (userId) => `dv.setup.declined.${userId}`;
const declined = (userId) => JSON.parse(localStorage.getItem(declinedKey(userId)) ?? '[]');

/** Documents in the inbox that fit a schema of the workspace or a new kind, or null. */
export async function loadOffer(userId, have) {
  const { proposal } = await api('/setup/offer');
  const schemas = stillOpen(proposal?.schemas ?? [], have, declined(userId));
  if (!schemas.length) return null;
  const market = await loadMarketplace();
  const nameOf = (id) => market.schemas.find((x) => x.id === id)?.name ?? id;
  return { text: offerText(schemas, nameOf, have), proposal: { ...proposal, schemas } };
}

/** Not offered again in this browser: new kinds at all, others only for these documents. */
export const declineOffer = (userId, { proposal }, have) =>
  localStorage.setItem(
    declinedKey(userId),
    JSON.stringify([
      ...declined(userId),
      ...proposal.schemas.flatMap((s) => (have.has(s.id) ? s.documentIds : [s.id])),
    ])
  );
