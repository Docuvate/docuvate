// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Entries of a dropdown. */

/** Pairs `[value, name]` and groups `{ group, options }` as one flat list. */
export const optionRows = (options, group = '') =>
  options
    .filter(Boolean)
    .flatMap((x) =>
      Array.isArray(x)
        ? [{ raw: x[0], value: String(x[0] ?? ''), name: String(x[1]), group }]
        : optionRows(x.options, x.group)
    );

/**
 * Position of the entry the typed letters lead to, from `at` on and around the end, or `at` if there
 * is none. The same letter again moves on to the next entry with it.
 */
export function typeAhead(rows, text, at) {
  const again = [...text].every((c) => c === text[0]);
  const want = (again ? text[0] : text).toLowerCase();
  const start = again ? at + 1 : Math.max(0, at);
  for (let i = 0; i < rows.length; i++) {
    const k = (start + i) % rows.length;
    if (rows[k].name.trim().toLowerCase().startsWith(want)) return k;
  }
  return Math.max(0, at);
}

/** Neighbouring entries of the same group together, in the order of the list. */
export function groupRuns(rows) {
  const runs = [];
  for (const row of rows)
    if (runs.at(-1)?.group === row.group) runs.at(-1).rows.push(row);
    else runs.push({ group: row.group, rows: [row] });
  return runs;
}
