// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What the table tools of the ribbon do to a table, without a page around them. */

/** Splits the given part between two lines, or the largest one. */
function split(lines, part) {
  const at = [0, ...lines, 1];
  const sizes = at.slice(1).map((v, i) => v - at[i]);
  const i = part ?? sizes.indexOf(Math.max(...sizes));
  return lines.toSpliced(i, 0, (at[i] + at[i + 1]) / 2);
}
/** Without the line behind a part; the last part has only the one before it. */
const join = (lines, part) => lines.filter((_, i) => i !== Math.min(part, lines.length - 1));

/** What can be done with a cell: its joined area, the role of its row, joining to the right. */
export function cellState(table, cell) {
  if (!table || !cell) return {};
  const merges = table.merges ?? [];
  return {
    joined: merges.find((m) => m.r === cell.r && m.c === cell.c),
    role: table.roles?.[cell.r],
    // There is a right neighbour and neither is part of a joined cell yet.
    canMerge:
      cell.c < table.cols.length &&
      !merges.some((m) => m.r === cell.r && Math.abs(m.c - cell.c) < 2),
  };
}

/** The change a tool makes: `[name, changed parts]`. A role chosen again is taken back. */
export function tableChange(table, cell, op) {
  const { cols, rows, merges = [], roles = {} } = table;
  const { joined, role } = cellState(table, cell);
  switch (op) {
    case 'addcol':
      return ['Spaltengrenze', { cols: split(cols, cell?.c) }];
    case 'addrow':
      return ['Zeilengrenze', { rows: split(rows, cell?.r) }];
    case 'delcol':
      return ['Spaltengrenze löschen', { cols: join(cols, cell.c) }];
    case 'delrow':
      return ['Zeilengrenze löschen', { rows: join(rows, cell.r) }];
    case 'merge':
      return ['Zellen verbinden', { merges: [...merges, { r: cell.r, c: cell.c, cs: 2 }] }];
    case 'split':
      return ['Zelle teilen', { merges: merges.filter((m) => m !== joined) }];
    default:
      return ['Zellrolle', { roles: { ...roles, [cell.r]: role === op ? 'data' : op } }];
  }
}
