// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Plain text files as pages. The line grid is the same as in the worker
 * (infrastructure/office/text_pages.py), so recognized blocks lie on the lines shown here.
 * Both sides are tested against apps/worker/tests/fixtures/text_pages.json. */

export const GRID = { cols: 90, rows: 60, marginX: 0.08, marginY: 0.06, ratio: 842 / 595 };
const TAB = '    ';

/** UTF-8 or UTF-16 with BOM, otherwise Windows-1252 (common for older German files). */
export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Break at the last space that fits, or inside a word that is longer than the line. */
function wrap(line) {
  let rest = [...line.replaceAll('\t', TAB).trimEnd()];
  const out = [];
  while (rest.length > GRID.cols) {
    const space = rest.lastIndexOf(' ', GRID.cols);
    const lead = rest.findIndex((c) => c !== ' ');
    const cut = space > lead ? space : GRID.cols;
    out.push(rest.slice(0, cut).join('').trimEnd());
    rest = rest.slice(rest[cut] === ' ' ? cut + 1 : cut);
  }
  out.push(rest.join(''));
  return out;
}

/** Pages of at most GRID.rows lines; always at least one page. */
export function paginateText(text) {
  const lines = text
    .replace(/\r\n?|\f/g, '\n')
    .replace(/\n+$/, '')
    .split('\n')
    .flatMap(wrap);
  const pages = [];
  for (let i = 0; i < lines.length; i += GRID.rows) pages.push(lines.slice(i, i + GRID.rows));
  return pages;
}

export function renderTextPage(lines, width) {
  const height = Math.round(width * GRID.ratio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, width, height);
  g.fillStyle = '#1b1b1f';
  const cell = ((1 - 2 * GRID.marginX) * width) / GRID.cols;
  const line = ((1 - 2 * GRID.marginY) * height) / GRID.rows;
  g.font = `${cell / 0.6}px ui-monospace, Menlo, Consolas, "Liberation Mono", monospace`;
  g.textBaseline = 'middle';
  lines.forEach((text, i) => {
    if (!text) return;
    const span = [...text].length * cell;
    const y = GRID.marginY * height + (i + 0.5) * line;
    // Fonts differ a little in width; scaling keeps every line on the grid.
    const scale = span / (g.measureText(text).width || span);
    g.save();
    g.translate(GRID.marginX * width, y);
    g.scale(scale, 1);
    g.fillText(text, 0, 0);
    g.restore();
  });
  return { src: canvas.toDataURL('image/png'), ratio: height / width };
}
