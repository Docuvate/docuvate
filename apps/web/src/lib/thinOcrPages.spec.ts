// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { nextThinOcrPage, thinOcrPages } from './thinOcrPages';

describe('thinOcrPages', () => {
  it('flags pages with little text and missing pages in range', () => {
    expect(
      thinOcrPages(
        [
          { page: 1, text: 'hello world this is enough', x: 0, y: 0, width: 1, height: 1 },
          { page: 2, text: 'x', x: 0, y: 0, width: 1, height: 1 },
        ],
        3
      )
    ).toEqual([2, 3]);
  });

  it('returns next thin page wrapping past the end', () => {
    expect(nextThinOcrPage([2, 5, 9], 5)).toBe(9);
    expect(nextThinOcrPage([2, 5, 9], 9)).toBe(2);
    expect(nextThinOcrPage([], 1)).toBeNull();
  });
});
