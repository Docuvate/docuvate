// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock } from '@docuvate/contracts';

/** Pages with little or no OCR text (character budget). */
const THIN_CHAR_BUDGET = 24;

/**
 * Returns 1-based page numbers that look empty or thin in the extraction blocks.
 * When `pageCount` is set, includes pages that have zero blocks.
 */
export function thinOcrPages(
  blocks: readonly ExtractionBlock[],
  pageCount: number
): number[] {
  const charsByPage = new Map<number, number>();
  for (const block of blocks) {
    if (!Number.isInteger(block.page) || block.page < 1) continue;
    const len = block.text?.trim().length ?? 0;
    charsByPage.set(block.page, (charsByPage.get(block.page) ?? 0) + len);
  }
  const thin: number[] = [];
  const last = Math.max(pageCount, ...charsByPage.keys(), 0);
  for (let page = 1; page <= last; page++) {
    if ((charsByPage.get(page) ?? 0) < THIN_CHAR_BUDGET) {
      thin.push(page);
    }
  }
  return thin;
}

/** Next thin page after `current`, wrapping; null when none or only the current page. */
export function nextThinOcrPage(
  thinPages: readonly number[],
  current: number
): number | null {
  if (thinPages.length === 0) return null;
  const after = thinPages.find((page) => page > current);
  if (after !== undefined) return after;
  if (thinPages[0] !== current) return thinPages[0];
  return thinPages.length > 1 ? thinPages[1] : null;
}
