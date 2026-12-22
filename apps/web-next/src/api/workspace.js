// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Loads the signed-in user's workspace from the API and maps it to the shapes the screens use. */
import { failureText } from '../i18n.js';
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
const PAGE_SIZE = 200;

function formatBytes(n) {
  if (!n && n !== 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

/** German or plain amount text to a number; null when it is not one. */
function parseAmount(text) {
  if (text == null) return null;
  const s = String(text).replace(/[^\d,.-]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  const normalized =
    lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function currencyOf(text) {
  const t = String(text ?? '');
  if (/€|\bEUR\b/i.test(t)) return 'EUR';
  if (/\bCHF\b/i.test(t)) return 'CHF';
  if (/£|\bGBP\b/i.test(t)) return 'GBP';
  if (/\$|\bUSD\b/i.test(t)) return 'USD';
  return null;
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

function mapFields(detail, schema) {
  if (!schema) return [];
  const extracted = detail?.extraction?.fields ?? [];
  const byKey = new Map(extracted.map((f) => [plainKey(f.key), f]));
  const out = [];
  for (const sf of schema.fields) {
    const hit = byKey.get(sf.key);
    const text = hit?.value?.trim() ? hit.value.trim() : null;
    if (!text && !sf.required) continue;
    const numeric = sf.type === 'currency' || sf.type === 'decimal';
    const value = text == null ? null : numeric ? (parseAmount(text) ?? text) : text;
    out.push({
      key: sf.key,
      label: sf.name,
      value,
      raw: text,
      // Confirmed as empty: the document really does not contain this value.
      notPresent: text == null && !!hit?.userConfirmed,
      conf: text == null ? 0 : (hit.confidence ?? 0.5),
      st: text == null ? 'missing' : hit.userConfirmed ? 'confirmed' : 'extracted',
      cur: sf.type === 'currency' ? (currencyOf(text) ?? undefined) : undefined,
      apiKey: hit?.key ?? sf.key,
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

function mapDocument(dto, detail, schemas) {
  const schema = schemaForDoc(dto, schemas);
  const fields = mapFields(detail, schema);
  const labels = dto.tags.filter((t) => !t.isInbox).map((t) => t.name);
  let state = STATUS[dto.status];
  if (!state) {
    const open =
      fields.some(
        (f) => (f.st === 'missing' && !f.notPresent) || (f.st === 'extracted' && f.conf < 0.85)
      ) || (dto.tagSuggestions?.length ?? 0) > 0;
    state = open ? 'review' : 'ready';
  }
  const total = fields.find((f) => f.key === 'total_amount' || f.key === 'invoice_amount');
  const vendor = fields.find((f) => f.key === 'vendor');
  return {
    id: dto.id,
    title: dto.title?.trim() || dto.filename,
    file: dto.filename,
    folder: dto.folderId ?? 'all',
    schema: schema?.id ?? null,
    labels,
    state,
    note: failureText(dto.extractionFailureReason),
    date: (dto.documentDate ?? dto.createdAt ?? '').slice(0, 10),
    pages: detail?.extraction?.layoutIrPages?.length ?? null,
    size: formatBytes(dto.fileSizeBytes),
    from: vendor?.raw ?? dto.ownerLine ?? '—',
    total:
      total && typeof total.value === 'number'
        ? { v: total.value, cur: total.cur ?? 'EUR' }
        : undefined,
    fields,
    mime: dto.mimeType,
    api: detail ?? dto,
  };
}

function mapFolders(items) {
  const byParent = new Map();
  for (const f of items) {
    const p = f.parentId ?? null;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(f);
  }
  const node = (f) => {
    const kids = byParent.get(f.id) ?? [];
    return {
      id: f.id,
      name: f.name,
      icon: 'folder',
      ...(kids.length ? { children: kids.map(node) } : {}),
    };
  };
  return [
    { id: 'all', name: 'Alle Dokumente', icon: 'files' },
    ...(byParent.get(null) ?? []).map(node),
  ];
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
  const detail = await api(`/documents/${id}`);
  return mapDocument(detail, detail, schemas);
}

/** One page of the document list with field values, newest first. */
async function documentPage(cursor) {
  const after = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
  return api(
    `/documents?limit=${PAGE_SIZE}&sort=createdAt&order=desc&includeFields=true${after}`
  );
}

const mapPage = (items, schemas) =>
  items.map((d) => mapDocument(d, { ...d, extraction: { fields: d.fields ?? [] } }, schemas));

/** Adds a page to the list. Documents already there may be newer than the page and stay. */
export function mergeDocuments(docs, page) {
  const known = new Set(docs.map((d) => d.id));
  return [...docs, ...page.filter((d) => !known.has(d.id))];
}

/** Loads every page after the first; `onPage` gets the mapped documents of each one. */
export async function loadRemainingDocuments(cursor, getSchemas, onPage, isCancelled) {
  let next = cursor;
  while (next && !isCancelled()) {
    const res = await documentPage(next);
    if (isCancelled()) return;
    next = res.hasMore ? res.nextCursor : null;
    onPage(mapPage(res.items ?? [], getSchemas()), next);
  }
}

/** Everything the screens need right after sign-in. Further documents follow in the background. */
export async function loadWorkspace() {
  const [docsRes, foldersRes, tagsRes, schemasRes, stats, dupRes] = await Promise.all([
    documentPage(null),
    api('/folders'),
    api('/tags'),
    api('/extraction-schemas'),
    api('/dashboard/statistics'),
    api('/duplicate-sets?limit=100').catch(() => ({ items: [] })),
  ]);
  const tags = tagsRes.items ?? [];
  const tagsById = new Map(tags.map((t) => [t.id, t]));
  const schemas = (schemasRes.items ?? []).map((s) => mapSchema(s, tagsById));
  const docs = mapPage(docsRes.items ?? [], schemas);
  const dupSets = dupRes.items ?? [];
  markDuplicates(docs, dupSets);
  return {
    dupSets,
    docs,
    nextCursor: docsRes.hasMore ? docsRes.nextCursor : null,
    total: docsRes.total ?? docs.length,
    schemas,
    folders: mapFolders(foldersRes.items ?? []),
    labels: tags.filter((t) => !t.isInbox).map((t) => t.name),
    tags,
    stats,
  };
}
