// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock, LayoutIrDocument } from '@docuvate/contracts';

import { isRecord } from './apiErrors';

const LINE_Y_TOLERANCE = 0.014;

function normalizeExtractionBlock(raw: unknown): ExtractionBlock | null {
  if (!isRecord(raw)) return null;
  const page = Number(raw.page);
  const x = Number(raw.x);
  const y = Number(raw.y);
  const width = Number(raw.width);
  const height = Number(raw.height);
  const textValue = raw.text;
  const text = typeof textValue === 'string' ? textValue.trim() : '';
  if (!Number.isFinite(page) || page < 1 || !text) return null;
  if (![x, y, width, height].every(Number.isFinite)) return null;

  const blockIndexRaw = raw.blockIndex ?? raw.block_index;
  const blockIndex =
    blockIndexRaw === undefined || blockIndexRaw === null ? undefined : Number(blockIndexRaw);

  return {
    page,
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y)),
    width: Math.min(1, Math.max(0, width)),
    height: Math.min(1, Math.max(0, height)),
    text,
    blockIndex: Number.isFinite(blockIndex) ? blockIndex : undefined,
  };
}

export function normalizeExtractionBlocks(raw: unknown): ExtractionBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: ExtractionBlock[] = [];
  for (const item of raw) {
    const block = normalizeExtractionBlock(item);
    if (block) out.push(block);
  }
  return out;
}

/** Positioned extraction blocks from layout IR when persisted OCR blocks are empty. */
export function extractionBlocksFromLayoutIr(doc: LayoutIrDocument): ExtractionBlock[] {
  const out: ExtractionBlock[] = [];
  let nextBlockIndex = 0;
  for (const pageIr of doc.pages) {
    const sources = pageIr.blocks.length > 0 ? pageIr.blocks : (pageIr.lines ?? []);
    for (const source of sources) {
      const block = normalizeExtractionBlock({
        page: source.page ?? pageIr.page,
        x: source.x,
        y: source.y,
        width: source.width,
        height: source.height,
        text: source.text,
        blockIndex: source.blockIndex,
      });
      if (!block) continue;
      if (block.blockIndex === undefined) {
        block.blockIndex = nextBlockIndex;
      }
      nextBlockIndex += 1;
      out.push(block);
    }
  }
  return out;
}

/** Usable page box for a layout-preserving text canvas. */
export function blockHasLayoutGeometry(block: ExtractionBlock): boolean {
  return block.width > 0.002 && block.height > 0.002;
}

/** True when enough blocks carry usable page boxes for a layout-preserving text canvas. */
export function blocksHaveLayoutGeometry(blocks: readonly ExtractionBlock[]): boolean {
  if (blocks.length === 0) return false;
  const withBox = blocks.filter(blockHasLayoutGeometry).length;
  return withBox >= Math.ceil(blocks.length / 2);
}

export function groupBlocksIntoLines(blocks: ExtractionBlock[], page: number): ExtractionBlock[][] {
  const sorted = [...blocks]
    .filter((b) => b.page === page)
    .sort((a, b) => {
      if (Math.abs(a.y - b.y) > LINE_Y_TOLERANCE) return a.y - b.y;
      return a.x - b.x;
    });

  const lines: ExtractionBlock[][] = [];
  for (const block of sorted) {
    const lastLine = lines.at(-1);
    if (lastLine && Math.abs(lastLine[0].y - block.y) <= LINE_Y_TOLERANCE) {
      lastLine.push(block);
    } else {
      lines.push([block]);
    }
  }
  return lines;
}

export function textFromExtractionBlocks(blocks: ExtractionBlock[]): string {
  if (blocks.length === 0) return '';
  const pages = [...new Set(blocks.map((b) => b.page))].sort((a, b) => a - b);
  const parts: string[] = [];
  for (const page of pages) {
    const lines = groupBlocksIntoLines(blocks, page);
    const pageText = lines.map((line) => line.map((b) => b.text).join(' ')).join('\n');
    if (pageText.trim()) parts.push(pageText);
  }
  return parts.join('\n\n').trim();
}

export function findBlockIndex(blocks: ExtractionBlock[], target: ExtractionBlock): number {
  const idx = blocks.indexOf(target);
  if (idx >= 0) return idx;
  return blocks.findIndex(
    (b) =>
      b.page === target.page &&
      b.text === target.text &&
      Math.abs(b.x - target.x) < 0.0001 &&
      Math.abs(b.y - target.y) < 0.0001
  );
}

function blockCenter(block: ExtractionBlock): { x: number; y: number } {
  return { x: block.x + block.width / 2, y: block.y + block.height / 2 };
}

function distanceToBlock(nx: number, ny: number, block: ExtractionBlock): number {
  const cx = blockCenter(block).x;
  const cy = blockCenter(block).y;
  return Math.hypot(nx - cx, ny - cy);
}

/** Pick the extraction block at normalized page coordinates (0–1), if any. */
function findBlockAtPoint(
  blocks: ExtractionBlock[],
  page: number,
  nx: number,
  ny: number
): ExtractionBlock | null {
  const clampedX = Math.min(1, Math.max(0, nx));
  const clampedY = Math.min(1, Math.max(0, ny));
  const onPage = blocks.filter((b) => b.page === page);
  if (onPage.length === 0) return null;

  const hits = onPage.filter(
    (b) =>
      clampedX >= b.x && clampedX <= b.x + b.width && clampedY >= b.y && clampedY <= b.y + b.height
  );
  if (hits.length > 0) {
    return hits.sort((a, b) => a.width * a.height - b.width * b.height)[0] ?? null;
  }

  let best: ExtractionBlock | null = null;
  let bestDist = Infinity;
  for (const block of onPage) {
    const d = distanceToBlock(clampedX, clampedY, block);
    if (d < bestDist) {
      bestDist = d;
      best = block;
    }
  }
  const nearestThreshold = 0.08;
  return bestDist <= nearestThreshold ? best : null;
}

export function findBlockIndexAtPoint(
  blocks: ExtractionBlock[],
  page: number,
  nx: number,
  ny: number
): number {
  const block = findBlockAtPoint(blocks, page, nx, ny);
  if (!block) return -1;
  return findBlockIndex(blocks, block);
}
