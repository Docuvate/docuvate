// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Structure objects of a document, from the recognized layout plus located field values. All geometry
 * is page-relative (0..1), like the editor expects. Pure functions. */
import { sameBox } from './geometry.js';

/** Body text size: the font size that carries half of the page's characters. */
function bodySize(blocks) {
  const sized = blocks
    .filter((b) => b.fontSizePt)
    .map((b) => [b.fontSizePt, b.text.length])
    .sort((a, b) => a[0] - b[0]);
  const total = sized.reduce((n, [, c]) => n + c, 0);
  let acc = 0;
  for (const [size, chars] of sized) {
    acc += chars;
    if (acc * 2 >= total) return size;
  }
  return 10;
}

const norm = (t) =>
  String(t ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Headings: what the analysis named one. Older layouts name nothing; there it is text clearly larger,
 * or bold and larger, than the page's body text. */
function isHeading(block, bodySize) {
  if (block.part) return block.part === 'heading';
  const size = block.fontSizePt ?? bodySize;
  return (
    block.text.trim().length > 1 &&
    (size >= bodySize * 1.5 ||
      (block.weight === 'bold' && size >= bodySize * 1.15 && block.text.length < 90))
  );
}

/** Paragraphs: consecutive blocks that touch vertically and overlap horizontally. */
function paragraphs(blocks) {
  const sorted = [...blocks].sort((a, b) => a.y - b.y || a.x - b.x);
  const out = [];
  for (const b of sorted) {
    const last = out.find((q) => {
      const gap = b.y - (q.y + q.h);
      const overlap = Math.min(q.x + q.w, b.x + b.width) - Math.max(q.x, b.x);
      return (
        gap > -b.height * 0.5 &&
        gap < b.height * 0.9 &&
        overlap > 0 &&
        Math.abs(q.size - (b.fontSizePt ?? q.size)) < 1.5
      );
    });
    if (last) {
      const x2 = Math.max(last.x + last.w, b.x + b.width);
      const y2 = Math.max(last.y + last.h, b.y + b.height);
      last.x = Math.min(last.x, b.x);
      last.w = x2 - last.x;
      last.h = y2 - last.y;
      last.text += '\n' + b.text;
    } else
      out.push({ x: b.x, y: b.y, w: b.width, h: b.height, text: b.text, size: b.fontSizePt ?? 10 });
  }
  return out;
}

function tableObject(t, i) {
  const rows = t.rows ?? [];
  const colEdges = new Set();
  const rowEdges = [];
  for (const row of rows) {
    if (row[0]) rowEdges.push((row[0].y - t.y) / t.height);
    for (const c of row) colEdges.add(Math.round(((c.x - t.x) / t.width) * 1000) / 1000);
  }
  const cols = [...colEdges].filter((v) => v > 0.01 && v < 0.99).sort((a, b) => a - b);
  const head = (rows[0] ?? []).map((c) => c.text);
  return {
    id: `tbl-${t.page}-${i}`,
    type: 'table',
    page: t.page,
    x: t.x,
    y: t.y,
    w: t.width,
    h: t.height,
    label: `Tabelle ${i + 1}`,
    semantic: `${rows.length} Zeilen · ${t.columnCount} Spalten`,
    cols,
    rows: rowEdges.filter((v) => v > 0.01 && v < 0.99),
    roles: rows[0]?.some((c) => c.cellRole === 'header') ? { 0: 'header' } : {},
    cells: rows.slice(1).map((r) => r.map((c) => c.text)),
    head,
    borders: '—',
  };
}

/** Find where a field value is printed: the block whose text contains it. */
function locate(value, blocks) {
  const needle = norm(value);
  if (!needle) return null;
  return (
    blocks.find((b) => norm(b.text) === needle) ??
    blocks.find((b) => norm(b.text).includes(needle)) ??
    null
  );
}

/** Some embedded fonts carry no descent; their boxes then end on the baseline and cut off g, p and
 * commas. Such a box moves down by the usual descent. */
const DESCENT_EM = 0.21;
function withDescent(b) {
  const onBaseline =
    b.textOriginY != null && !b.rotationDeg && b.textOriginY - b.y > b.height * 0.97;
  return onBaseline ? { ...b, y: b.y + b.height * DESCENT_EM } : b;
}

/** A named heading may consist of several runs: its number, its words, a second line. */
function headingLines(blocks) {
  const out = [];
  for (const b of [...blocks].sort((p, q) => p.y - q.y || p.x - q.x)) {
    const size = b.fontSizePt ?? 0;
    const last = out.find((q) => {
      if (!b.part || Math.abs((q.fontSizePt ?? 0) - size) > 0.5) return false;
      const rowGap = Math.max(b.x - (q.x + q.width), q.x - (b.x + b.width));
      const sameRow = Math.abs(b.y + b.height / 2 - q.lastMiddle) < b.height * 0.5;
      if (sameRow) return rowGap < b.height * 3;
      const gap = b.y - (q.y + q.height);
      return gap > -b.height * 0.5 && gap < b.height * 0.6 && rowGap < 0;
    });
    if (!last) {
      out.push({ ...b, lastMiddle: b.y + b.height / 2 });
      continue;
    }
    const right = Math.max(last.x + last.width, b.x + b.width);
    const bottom = Math.max(last.y + last.height, b.y + b.height);
    last.x = Math.min(last.x, b.x);
    last.width = right - last.x;
    last.height = bottom - last.y;
    last.text = `${last.text.trim()} ${b.text.trim()}`;
    last.lastMiddle = b.y + b.height / 2;
  }
  return out;
}

/** The part of a box that lies on the page. */
function onPage(t) {
  const x = Math.max(0, t.x);
  const y = Math.max(0, t.y);
  return {
    ...t,
    x,
    y,
    width: Math.min(1, t.x + t.width) - x,
    height: Math.min(1, t.y + t.height) - y,
  };
}

/**
 * Objects of all pages: headings, text blocks and tables from the layout, plus located field values.
 * `dismissed` are recognized objects a person has deleted; the text of a dismissed table shows as
 * text again.
 */
export function buildObjects(ir, doc, dismissed = []) {
  const gone = (o) => dismissed.some((d) => d.type === o.type && sameBox(d, o) > 0.6);
  const objs = [];
  const pages = ir?.pages ?? [];
  let tableIndex = 0;
  for (const p of pages) {
    const blocks = (p.blocks ?? []).filter((b) => b.text?.trim()).map(withDescent);
    const tables = (p.tables ?? [])
      .map((t) => tableObject({ ...onPage(t), page: t.page ?? p.page }, tableIndex++))
      .filter((t) => !gone(t));
    const body = bodySize(blocks);
    const inTable = (b) =>
      tables.some(
        (t) => b.x >= t.x - 0.005 && b.y >= t.y - 0.005 && b.x <= t.x + t.w && b.y <= t.y + t.h
      );
    const free = blocks.filter((b) => !inTable(b));
    const headings = free.filter((b) => isHeading(b, body));
    headingLines(headings).forEach((b, i) =>
      objs.push({
        id: `h-${p.page}-${i}`,
        type: 'heading',
        page: p.page,
        x: b.x,
        y: b.y,
        w: b.width,
        h: b.height,
        label: b.text.trim().slice(0, 80),
        level: (b.fontSizePt ?? body) >= body * 1.6 ? 1 : 2,
      })
    );
    paragraphs(free.filter((b) => !headings.includes(b))).forEach((para, i) =>
      objs.push({
        id: `t-${p.page}-${i}`,
        type: 'text',
        page: p.page,
        x: para.x,
        y: para.y,
        w: para.w,
        h: para.h,
        label: para.text.split('\n')[0].slice(0, 60),
        text: para.text,
      })
    );
    objs.push(...tables);
  }
  const allBlocks = pages.flatMap((p) =>
    (p.blocks ?? []).map((b) => ({ ...withDescent(b), page: b.page ?? p.page }))
  );
  for (const fl of doc.fields) {
    const hit = fl.raw ? locate(fl.raw, allBlocks) : null;
    if (hit)
      objs.push({
        id: 'f-' + fl.key,
        type: 'field',
        page: hit.page,
        x: hit.x,
        y: hit.y,
        w: Math.max(hit.width, 0.04),
        h: Math.max(hit.height, 0.014),
        label: fl.label,
        key: fl.key,
      });
  }
  return objs.filter((o) => o.type === 'table' || !gone(o));
}

/**
 * The whole document in reading order, one group per page. Headings always show; the other objects
 * only on the open page, so a long document stays an overview.
 */
export function outline(objs, count, open) {
  const pages = Array.from({ length: count }, (_, i) => ({ page: i + 1, items: [], more: 0 }));
  for (const o of [...objs].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const group = pages[o.page - 1];
    if (!group) continue;
    if (o.type === 'heading' || o.page === open) group.items.push(o);
    else group.more += 1;
  }
  return pages;
}

/** Reading-order text of one page, for the text representation. */
export function pageText(ir, page) {
  const p = ir?.pages?.find((x) => x.page === page);
  if (!p) return [];
  const body = bodySize((p.blocks ?? []).filter((b) => b.text?.trim()));
  return paragraphs((p.blocks ?? []).filter((b) => b.text?.trim())).map((para) => ({
    txt: para.text.replace(/\n/g, ' '),
    bold: false,
    size: body,
  }));
}
