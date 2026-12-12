// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * PostgreSQL text and jsonb cannot hold U+0000. Some PDFs carry NUL characters in their text
 * layer, and the worker passes them through. Remove them from every string of a decoded worker
 * response, so one bad character does not fail the whole document with
 * `invalid byte sequence for encoding "UTF8": 0x00`.
 */
const NUL = String.fromCharCode(0);

export function stripNulDeep(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.includes(NUL) ? value.split(NUL).join('') : value;
  }
  if (Array.isArray(value)) {
    return value.map(stripNulDeep);
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key.split(NUL).join('')] = stripNulDeep(item);
    }
    return out;
  }
  return value;
}
