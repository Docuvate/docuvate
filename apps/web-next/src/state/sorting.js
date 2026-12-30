// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The list of unsorted documents: what is chosen for each, and what follows from it. A choice is
 * `schema:<id>`, `kind:<marketplace id>` for a schema that is still to be created, FILE or ''. */

export const FILE = 'file';

/** Rows of the list from the API, sure ones ticked. */
export const sortRows = (items, docs, schemas) =>
  items
    .filter((x) => docs.some((d) => d.id === x.documentId))
    .map(({ documentId, schemaId, kind, sure }) => {
      const choice = schemas.some((s) => s.id === schemaId)
        ? 'schema:' + schemaId
        : kind
          ? 'kind:' + kind.id
          : '';
      const certain = sure && !!choice;
      return {
        id: documentId,
        kind,
        choice,
        on: certain,
        group: certain ? 'sure' : choice ? 'unsure' : 'none',
      };
    });

/** A person's own choice counts, so it ticks the row. */
export const chooseKind = (row, choice) => ({ ...row, choice, on: true, touched: true });

/** Fresh suggestions never replace what a person has already decided in the list. */
export const keepTouched = (rows, old) =>
  rows.map((row) => old?.find((r) => r.id === row.id && r.touched) ?? row);

/** What the ticked rows ask for, documents of the same kind together. */
export function sortPlan(rows, docs) {
  const ticked = rows.filter((r) => r.on && r.choice);
  const groups = (prefix) => {
    const found = new Map();
    for (const r of ticked)
      if (r.choice.startsWith(prefix)) {
        const id = r.choice.slice(prefix.length);
        const entry = found.get(id) ?? { id, label: r.kind?.name, documentIds: [] };
        entry.documentIds.push(r.id);
        found.set(id, entry);
      }
    return [...found.values()];
  };
  return {
    schemas: groups('schema:'),
    kinds: groups('kind:'),
    file: ticked
      .filter((r) => r.choice === FILE)
      .map((r) => [r.id, docs.find((d) => d.id === r.id).inbox]),
  };
}
