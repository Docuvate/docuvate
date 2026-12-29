// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Manual structure in the editor, persisted as document regions. Every change is a correction on
 * the server: it supersedes the previous region, survives reprocessing and feeds training. */
import { api } from '../api/client.js';

const plain = (key) => String(key ?? '').replace(/^(global|suggestion):/, '');
const uuid = () => crypto.randomUUID();

export function loadRegions(docId) {
  return api(`/documents/${docId}/regions`).then((r) => r.items ?? []);
}

/** Region (server) → editor object (page-relative; table lines relative to the table). */
export function regionToObject(r, labelOf) {
  const base = {
    id: 'r-' + r.id,
    regionId: r.id,
    page: r.page,
    x: r.x0,
    y: r.y0,
    w: r.x1 - r.x0,
    h: r.y1 - r.y0,
    manual: true,
  };
  if (r.role === 'field' && r.field) {
    const key = plain(r.field.fieldKey);
    return { ...base, type: 'field', key, apiKey: r.field.fieldKey, label: labelOf(key) };
  }
  if (r.role === 'table' && r.table) {
    const t = r.table;
    const rel = (axis, lo, size) =>
      t.rules
        .filter((x) => x.axis === axis)
        .map((x) => x.pos)
        .sort((a, b) => a - b)
        .slice(1, -1)
        .map((p) => (p - lo) / size);
    const nrows = Math.max(1, t.rules.filter((x) => x.axis === 'row').length - 1);
    const ncols = Math.max(1, t.rules.filter((x) => x.axis === 'col').length - 1);
    const grid = Array.from({ length: nrows }, () => Array(ncols).fill(''));
    for (const c of t.cells) if (grid[c.row] && c.col < ncols) grid[c.row][c.col] = c.text;
    const roles = {};
    for (let i = 0; i < t.headerRows; i += 1) roles[i] = 'header';
    for (let i = 0; i < t.footerRows; i += 1) roles[nrows - 1 - i] = 'total';
    for (const x of t.rowRoles) roles[x.row] = x.role === 'subtotal' ? 'total' : 'section';
    // The outer lines are the frame; older regions carry a narrower rectangle around the words.
    const span = (axis) =>
      t.rules
        .filter((x) => x.axis === axis)
        .map((x) => x.pos)
        .sort((a, b) => a - b);
    const [ys, xs] = [span('row'), span('col')];
    if (ys.length > 1) Object.assign(base, { y: ys[0], h: ys.at(-1) - ys[0] });
    if (xs.length > 1) Object.assign(base, { x: xs[0], w: xs.at(-1) - xs[0] });
    return {
      ...base,
      type: 'table',
      label: 'Tabelle',
      semantic: { line_items: 'Positionen', key_value: 'Schlüssel/Wert', other: 'Tabelle' }[
        t.tableType
      ],
      tableType: t.tableType,
      cols: rel('col', base.x, base.w),
      rows: rel('row', base.y, base.h),
      roles,
      merges: t.merges.map((m) => ({ r: m.row0, c: m.col0, cs: m.colSpan, rs: m.rowSpan })),
      grid,
      head: grid[0] ?? [],
      cells: grid.slice(1),
      borders: t.rules.some((x) => x.line !== 'unknown' && x.line !== 'none')
        ? 'teilweise'
        : 'keine erkannt',
    };
  }
  if (r.role === 'block' && r.block) {
    const type = r.block.blockType;
    return {
      ...base,
      type,
      level: r.block.headingLevel ?? undefined,
      label: { heading: 'Überschrift', text: 'Textblock', image: 'Bild' }[type] + ' (manuell)',
      meta: type === 'image' ? { kind: 'Bild' } : undefined,
    };
  }
  return null;
}

const rect = (o) => ({
  page: o.page,
  x0: clamp(o.x),
  y0: clamp(o.y),
  x1: clamp(o.x + o.w),
  y1: clamp(o.y + o.h),
});
const clamp = (v) => Math.min(1, Math.max(0, v));

function gridLines(o) {
  const rows = [0, ...(o.rows ?? []), 1].map((v) => clamp(o.y + v * o.h));
  const cols = [0, ...(o.cols ?? []), 1].map((v) => clamp(o.x + v * o.w));
  return [
    ...rows.map((pos) => ({ axis: 'row', pos })),
    ...cols.map((pos) => ({ axis: 'col', pos })),
  ];
}

function structure(o) {
  const nrows = (o.rows ?? []).length + 1;
  const roleEntries = Object.entries(o.roles ?? {}).map(([k, v]) => [Number(k), v]);
  let headerRows = 0;
  while (roleEntries.some(([k, v]) => k === headerRows && v === 'header')) headerRows += 1;
  let footerRows = 0;
  while (
    footerRows < nrows - headerRows &&
    roleEntries.some(([k, v]) => k === nrows - 1 - footerRows && v === 'total')
  )
    footerRows += 1;
  const rowRoles = roleEntries
    .filter(
      ([k, v]) => k >= headerRows && k < nrows - footerRows && (v === 'section' || v === 'total')
    )
    .map(([row, v]) => ({ row, role: v === 'total' ? 'subtotal' : 'section' }));
  const merges = (o.merges ?? []).map((m) => ({
    row0: m.r,
    col0: m.c,
    rowSpan: m.rs ?? 1,
    colSpan: m.cs ?? 1,
  }));
  return { headerRows, footerRows, rowRoles, merges };
}

/** Creates or updates the region behind an editor object; returns the server region. The value of a
 * field comes from the marked words unless the object carries one (`value`). */
export async function saveObject(docId, o) {
  if (o.type === 'table') {
    const created = await api(`/documents/${docId}/table-corrections`, {
      method: 'POST',
      body: {
        id: uuid(),
        op: o.regionId ? 'set_grid' : 'create',
        beforeRegionId: o.regionId ?? null,
        page: o.page,
        gridLines: gridLines(o),
      },
    });
    const region = created?.region ?? null;
    const s = structure(o);
    const target = region?.id ?? o.regionId;
    const res = await api(`/documents/${docId}/table-corrections`, {
      method: 'POST',
      body: { id: uuid(), op: 'set_headers', beforeRegionId: target, ...s },
    });
    return res?.region ?? region;
  }
  if (o.type === 'field') {
    const res = await api(`/documents/${docId}/corrections`, {
      method: 'POST',
      body: {
        id: uuid(),
        op: o.regionId ? 'reanchor' : 'create',
        fieldKey: o.apiKey ?? o.key,
        beforeRegionId: o.regionId ?? null,
        ...rect(o),
        valueOverride: o.value,
      },
    });
    return res?.region ?? null;
  }
  const res = await api(`/documents/${docId}/block-corrections`, {
    method: 'POST',
    body: {
      id: uuid(),
      op: o.regionId ? 'reanchor' : 'create',
      beforeRegionId: o.regionId ?? null,
      ...rect(o),
      blockType: o.type,
      headingLevel: o.type === 'heading' ? (o.level ?? 2) : null,
    },
  });
  return res?.region ?? null;
}

export async function removeObject(docId, o) {
  if (!o.regionId) return;
  const path =
    o.type === 'table'
      ? 'table-corrections'
      : o.type === 'field'
        ? 'corrections'
        : 'block-corrections';
  const body = { id: uuid(), op: 'remove', beforeRegionId: o.regionId };
  if (o.type === 'field') body.fieldKey = o.apiKey ?? o.key;
  await api(`/documents/${docId}/${path}`, { method: 'POST', body });
}

/** Region of a dismissed recognized object → its kind and place; null for every other region. */
export function regionToDismissed(r) {
  if (r.role !== 'ignore') return null;
  const type = r.table ? 'table' : r.block?.blockType;
  return { regionId: r.id, type, page: r.page, x: r.x0, y: r.y0, w: r.x1 - r.x0, h: r.y1 - r.y0 };
}

/** Hides a recognized object for good, also after a new analysis; returns the region behind it. */
export async function dismissObject(docId, o) {
  const res = await api(`/documents/${docId}/block-corrections`, {
    method: 'POST',
    body: { id: uuid(), op: 'dismiss', ...rect(o), blockType: o.type },
  });
  return res.region.id;
}

/** Shows a dismissed object again. */
export const restoreObject = (docId, regionId) =>
  api(`/documents/${docId}/block-corrections`, {
    method: 'POST',
    body: { id: uuid(), op: 'remove', beforeRegionId: regionId },
  });

export async function editCell(docId, o, row, col, text) {
  const res = await api(`/documents/${docId}/table-corrections`, {
    method: 'POST',
    body: { id: uuid(), op: 'edit_cell', beforeRegionId: o.regionId, cell: { row, col, text } },
  });
  return res?.region ?? null;
}

/** Rows and columns of a drawn table, taken from the words inside it. Returns the server region,
 * or null when it already reads like that. */
export async function recognizeTable(docId, o) {
  const res = await api(`/documents/${docId}/table-corrections`, {
    method: 'POST',
    body: {
      id: uuid(),
      op: 'create',
      beforeRegionId: o.regionId ?? null,
      page: o.page,
      x0: clamp(o.x),
      y0: clamp(o.y),
      x1: clamp(o.x + o.w),
      y1: clamp(o.y + o.h),
    },
  });
  return res?.region ?? null;
}
