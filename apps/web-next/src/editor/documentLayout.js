// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Real document pages and structure objects for the editor: the original rendered by pdf.js (or
 * the image itself), and objects from the layout IR plus located field values. All geometry is
 * page-relative (0..1), like the editor expects. */
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import { api } from '../api/client.js';
import { decodeText, paginateText, renderTextPage } from './textPages.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const RENDER_WIDTH_PX = 1400;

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

/** Headings: clearly larger or bold-and-larger than the page's body text. */
function isHeading(block, bodySize) {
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

export function buildObjects(ir, doc) {
  const objs = [];
  const pages = ir?.pages ?? [];
  let tableIndex = 0;
  for (const p of pages) {
    const blocks = (p.blocks ?? []).filter((b) => b.text?.trim());
    const body = bodySize(blocks);
    const inTable = (b) =>
      (p.tables ?? []).some(
        (t) =>
          b.x >= t.x - 0.005 && b.y >= t.y - 0.005 && b.x <= t.x + t.width && b.y <= t.y + t.height
      );
    const free = blocks.filter((b) => !inTable(b));
    const headings = free.filter((b) => isHeading(b, body));
    headings.forEach((b, i) =>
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
    (p.tables ?? []).forEach((t) =>
      objs.push(tableObject({ ...t, page: t.page ?? p.page }, tableIndex++))
    );
  }
  const allBlocks = pages.flatMap((p) =>
    (p.blocks ?? []).map((b) => ({ ...b, page: b.page ?? p.page }))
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
  return objs;
}

const TEXT_MIMES = new Set(['text/plain', 'text/markdown', 'text/csv']);

/** The file type has no page view (yet); the original can still be downloaded. */
export class NoPreviewError extends Error {}

/** Page images (data URLs) and aspect ratios of a document's original. */
export async function loadPages(doc) {
  if (doc.mime?.startsWith('image/')) {
    const res = await api(`/documents/${doc.id}/content`, { raw: true });
    const url = URL.createObjectURL(await res.blob());
    const ratio = await new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im.naturalHeight / im.naturalWidth || 1.414);
      im.onerror = () => resolve(1.414);
      im.src = url;
    });
    return { count: 1, page: async () => ({ src: url, ratio }) };
  }
  const hasPreview = !!doc.api?.previewAvailable;
  if (!hasPreview && TEXT_MIMES.has(doc.mime)) {
    const res = await api(`/documents/${doc.id}/content`, { raw: true });
    const pages = paginateText(decodeText(new Uint8Array(await res.arrayBuffer())));
    const cache = new Map();
    return {
      count: pages.length,
      async page(n) {
        if (!cache.has(n)) cache.set(n, renderTextPage(pages[n - 1] ?? [], RENDER_WIDTH_PX));
        return cache.get(n);
      },
    };
  }
  if (!hasPreview && doc.mime !== 'application/pdf') throw new NoPreviewError();
  const path = hasPreview ? 'preview' : 'content';
  const res = await api(`/documents/${doc.id}/${path}`, { raw: true });
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(await res.arrayBuffer()),
    // No eval-based font compilation: works under a strict Content-Security-Policy.
    isEvalSupported: false,
  }).promise;
  const cache = new Map();
  return {
    count: pdf.numPages,
    async page(n) {
      if (cache.has(n)) return cache.get(n);
      const pg = await pdf.getPage(n);
      const base = pg.getViewport({ scale: 1 });
      const viewport = pg.getViewport({ scale: RENDER_WIDTH_PX / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await pg.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const out = { src: canvas.toDataURL('image/png'), ratio: viewport.height / viewport.width };
      cache.set(n, out);
      return out;
    },
  };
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

export async function loadLayout(docId) {
  try {
    return await api(`/documents/${docId}/layout-ir`);
  } catch {
    return null;
  }
}
