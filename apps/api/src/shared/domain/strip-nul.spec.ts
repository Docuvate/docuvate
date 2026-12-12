// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { stripNulDeep } from './strip-nul.js';

const NUL = String.fromCharCode(0);

describe('stripNulDeep', () => {
  it('removes NUL from nested strings and keys and keeps everything else', () => {
    const input = {
      text: `Rech${NUL}nung`,
      blocks: [{ text: `${NUL}A`, page: 1, bbox: [0, 1] }],
      [`k${NUL}`]: null,
      ok: true,
    };
    expect(stripNulDeep(input)).toEqual({
      text: 'Rechnung',
      blocks: [{ text: 'A', page: 1, bbox: [0, 1] }],
      k: null,
      ok: true,
    });
  });

  it('returns the same string when there is nothing to remove', () => {
    const s = 'Rechnung';
    expect(stripNulDeep(s)).toBe(s);
  });
});
