// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Loads the signed-in user's workspace from the API and maps it to the shapes the screens use. */
import { loadRights } from '../extensions.js';
import { failureText } from '../i18n.js';
import { typed } from '../lib/values.js';
import { needsLook } from '../state/model.js';
import { api } from './client.js';

const FIELD_TYPE = { text: 'text', date: 'date', number: 'decimal', currency: 'currency' };
const API_FIELD_TYPE = {
  text: 'text',
  date: 'date',
  decimal: 'number',
  integer: 'number',
  currency: 'currency',
};

/** Editor schema → API draft. */
export function toDraft(s) {
  return {
    fields: s.fields.map((f) => ({
      key: f.key,
      label: f.name,
      fieldType: API_FIELD_TYPE[f.type] ?? 'text',
      required: !!f.required,
      description: f.desc ?? '',
      positiveExamples: f.pos ?? [],
      negativeExamples: f.neg ?? [],
      showInFilter: !!f.showInFilter,
      role: f.role || null,
    })),
    labelIds: s.assign.labelIds,
  };
}

function formatBytes(n) {
  if (!n && n !== 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

export function mapSchema(dto, tagsById) {
  const def = dto.draft;
  return {
    id: dto.id,
    name: dto.name,
    icon: dto.icon || 'blocks',
    desc: dto.description || '',
    version: dto.activeVersion ?? 0,
    active: dto.activeVersion != null,
    docs: dto.documentCount ?? 0,
    catalog: dto.catalog ?? null,
    quality: null,
    fields: def.fields.map((f) => ({
      id: f.key,
      key: f.key,
      name: f.label,
      type: FIELD_TYPE[f.fieldType] ?? 'text',
      required: f.required,
      card: 'one',
      desc: f.description ?? '',
      pos: f.positiveExamples ?? [],
      neg: f.negativeExamples ?? [],
      norm: '',
      valid: '',
      policy: 'review-below',
      threshold: 0.85,
      evidence: true,
      showInFilter: f.showInFilter,
      role: f.role ?? null,
      apiType: f.fieldType,
    })),
    tables: [],
    assign: {
      labels: (def.labelIds ?? []).map((id) => tagsById.get(id)?.name).filter(Boolean),
      labelIds: def.labelIds ?? [],
      types: [],
      learned: true,
      manual: true,
    },
    versions: (dto.versions ?? []).map((v) => ({
      v: v.version,
      date: (v.createdAt ?? '').slice(0, 10),
      who: '',
      note: v.note ?? '',
      active: v.version === dto.activeVersion,
    })),
    dirty: dto.hasUnpublishedChanges,
    api: dto,
  };
}

function schemaForDoc(doc, schemas) {
  const tagIds = new Set(doc.tags.map((t) => t.id));
  return (
    schemas.find((s) => s.active && s.assign.labelIds.some((id) => tagIds.has(id))) ??
    schemas.find((s) => s.active && s.assign.labelIds.length === 0) ??
    null
  );
}

function plainKey(key) {
  return key.replace(/^(global|suggestion):/, '');
}

function mapFields(extracted, schema) {
  if (!schema) return [];
  const byKey = new Map(extracted.map((f) => [plainKey(f.key), f]));
  const out = [];
  for (const sf of schema.fields) {
    const hit = byKey.get(sf.key);
    const text = hit?.value?.trim() ? hit.value.trim() : null;
    if (!text && !sf.required) continue;
    const read = text === null ? null : typed(sf.type, text);
    // Text that is no date or amount is shown as it is, but never counts as one.
    const bad = text !== null && read === null;
    const money = sf.type === 'currency' && read ? read : null;
    out.push({
      key: sf.key,
      label: sf.name,
      type: sf.type,
      value: bad ? text : money ? money.v : read,
      bad,
      raw: text,
      // Confirmed as empty: the document really does not contain this value.
      notPresent: text == null && !!hit?.userConfirmed,
      conf: text == null || bad ? 0 : (hit.confidence ?? 0.5),
      st: text == null ? 'missing' : hit.userConfirmed && !bad ? 'confirmed' : 'extracted',
      cur: money?.cur ?? undefined,
      apiKey: hit?.key ?? 'global:' + sf.key,
    });
  }
  return out;
}

const STATUS = {
  uploaded: 'uploaded',
  queued: 'queued',
  extracting: 'processing',
  failed: 'failed',
};

/** `values`: current field values from the bulk endpoint or from the document itself. */
function mapDocument(dto, values, schemas, pages) {
  const schema = schemaForDoc(dto, schemas);
  const fields = mapFields(values, schema);
  const open = fields.some(needsLook) || (!schema && dto.tags.some((t) => t.isInbox));
  return {
    id: dto.id,
    title: titleOf(dto),
    file: dto.filename,
    folder: dto.folderId ?? 'all',
    schema: schema?.id ?? null,
    labels: dto.tags.filter((t) => !t.isInbox).map((t) => t.name),
    labelIds: dto.tags.filter((t) => !t.isInbox).map((t) => t.id),
    inbox: dto.tags.find((t) => t.isInbox)?.id ?? null,
    state: STATUS[dto.status] ?? (open ? 'review' : 'ready'),
    note: failureText(dto.extractionFailureReason),
    date: (dto.documentDate ?? dto.createdAt ?? '').slice(0, 10),
    pages: pages ?? null,
    size: formatBytes(dto.fileSizeBytes),
    from: dto.ownerLine ?? '—',
    fields,
    mime: dto.mimeType,
    api: dto,
  };
}

/** The file name without its extension when nobody has given the document a title. */
function titleOf(dto) {
  const title = dto.title?.trim();
  return title && title !== dto.filename ? title : dto.filename.replace(/\.[a-z0-9]{2,5}$/i, '');
}

/** The oldest member of a duplicate set is the original; the others point at it. */
export function markDuplicates(docs, sets) {
  const byId = new Map(docs.map((d) => [d.id, d]));
  for (const d of docs) delete d.dupOf;
  for (const set of sets) {
    const members = [...set.documents].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    for (const m of members.slice(1)) {
      const d = byId.get(m.documentId);
      // The other document may be missing in the list, which shows one document per set.
      const of = members[0];
      if (d)
        Object.assign(d, {
          dupOf: of.documentId,
          dupTitle: of.title || of.filename,
          dupSet: set.setId,
        });
    }
  }
}

/** Fresh state of one document (after an action, or while it is being processed). */
export async function loadDocument(id, schemas) {
  const dto = await api(`/documents/${id}`);
  const values = dto.extraction?.fields ?? [];
  return {
    ...mapDocument(dto, values, schemas, dto.extraction?.layoutIrPages?.length),
    suggestions: (dto.tagSuggestions ?? []).map((t) => ({
      id: t.tag.id,
      confidence: t.confidence ?? null,
    })),
  };
}

/** Changes whenever documents were added, removed or edited, or automations and agents did something. */
export async function changeMark() {
  const [docs, automations, agents, mayDo] = await Promise.all([
    allowed(api('/documents?limit=1&sort=updatedAt&order=desc'), {}),
    allowed(api('/automations'), { items: [] }),
    allowed(api('/agents'), []),
    rights(),
  ]);
  return JSON.stringify([
    docs.total,
    docs.items?.[0]?.updatedAt,
    automations.items.map((a) => [a.id, a.runs, a.waiting]),
    agents.map((a) => [a.id, a.lastUsedAt]),
    mayDo,
  ]);
}

async function allDocuments() {
  const items = [];
  let cursor = null;
  do {
    const page = await api(
      '/documents?limit=200&sort=createdAt&order=desc' +
        (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')
    );
    items.push(...(page.items ?? []));
    cursor = page.hasMore ? page.nextCursor : null;
  } while (cursor);
  return items;
}

async function allValues() {
  const byDocument = new Map();
  let after = null;
  do {
    const page = await api('/field-values' + (after ? '?after=' + after : ''));
    for (const x of page.items) byDocument.set(x.documentId, x);
    after = page.nextAfter;
  } while (after);
  return byDocument;
}

export const rights = () => loadRights({ api });

const optional = (promise, fallback) => promise.catch(() => fallback);
/** Somebody whose rights leave out an area works without it; any other error counts. */
const allowed = (promise, fallback) =>
  promise.catch((e) => {
    if (e.status === 403) return fallback;
    throw e;
  });

/** Questions appear in the language of the account. */
export const loadTasks = (locale) =>
  optional(api('/automations/tasks?locale=' + (locale === 'en' ? 'en' : 'de')), []);

/** Everything the screens need right after sign-in. */
export async function loadWorkspace() {
  const settings = optional(api('/settings'), {});
  const [
    list,
    values,
    foldersRes,
    tagsRes,
    schemasRes,
    dupRes,
    serverTasks,
    automations,
    agents,
    mayDo,
  ] = await Promise.all([
    allowed(allDocuments(), []),
    allowed(allValues(), new Map()),
    allowed(api('/folders'), {}),
    allowed(api('/tags'), {}),
    allowed(api('/extraction-schemas'), {}),
    optional(api('/duplicate-sets?limit=100'), { items: [] }),
    settings.then((x) => loadTasks(x.locale)),
    optional(api('/automations'), { items: [], references: null }),
    optional(api('/agents'), []),
    rights(),
  ]);
  const tags = tagsRes.items ?? [];
  const tagsById = new Map(tags.map((t) => [t.id, t]));
  const schemas = (schemasRes.items ?? []).map((s) => mapSchema(s, tagsById));
  const docs = list.map((d) => {
    const v = values.get(d.id);
    return mapDocument(d, v?.fields ?? [], schemas, v?.pageCount);
  });
  const dupSets = dupRes.items ?? [];
  markDuplicates(docs, dupSets);
  return {
    dupSets,
    docs,
    schemas,
    folders: foldersRes.items ?? [],
    rights: mayDo,
    tags,
    serverTasks,
    automations,
    agents,
    settings: await settings,
  };
}
