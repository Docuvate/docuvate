// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DocumentRegionTableDto,
  DocumentRegionTableGridLineDto,
  LayoutToken,
} from '@docuvate/contracts';
import { validTableMerges } from '@docuvate/contracts';

import { ValidationError } from '../../../shared/domain/errors.js';

const MIN_GAP = 0.002;

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface TableGrid {
  rows: number[];
  cols: number[];
}

export function emptyTable(): DocumentRegionTableDto {
  return {
    tableType: 'other',
    headerRows: 0,
    footerRows: 0,
    headerCols: 0,
    trailingHeaderCols: 0,
    banded: false,
    rowRoles: [],
    rules: [],
    merges: [],
    cells: [],
  };
}

/**
 * Frame of a table proposed from its words: half a line of air on every side, so the frame neither
 * cuts descenders nor sits on the first and last row.
 */
export function padTableRect(hull: Rect, tokens: readonly LayoutToken[]): Rect {
  const heights = tokens.map((token) => token.y1 - token.y0).sort((a, b) => a - b);
  const pad = (heights[Math.floor(heights.length / 2)] ?? 0) / 2;
  return {
    x0: Math.max(0, hull.x0 - pad),
    y0: Math.max(0, hull.y0 - pad),
    x1: Math.min(1, hull.x1 + pad),
    y1: Math.min(1, hull.y1 + pad),
  };
}

/** Sorted, de-duplicated boundaries per axis; at least the two outer edges each. */
export function parseGridLines(lines: readonly DocumentRegionTableGridLineDto[]): TableGrid {
  const axis = (name: 'row' | 'col') => {
    const values = lines
      .filter((line) => line.axis === name)
      .map((line) => line.pos)
      .sort((a, b) => a - b);
    if (values.some((pos) => !Number.isFinite(pos) || pos < 0 || pos > 1)) {
      throw new ValidationError('documents.tableStructureInvalid');
    }
    const unique: number[] = [];
    for (const pos of values) {
      if (unique.length === 0 || pos - (unique.at(-1) ?? 0) >= MIN_GAP) {
        unique.push(pos);
      }
    }
    if (unique.length < 2) {
      throw new ValidationError('documents.tableStructureInvalid');
    }
    return unique;
  };
  return { rows: axis('row'), cols: axis('col') };
}

export function gridRect(grid: TableGrid): Rect {
  return {
    x0: grid.cols[0] ?? 0,
    y0: grid.rows[0] ?? 0,
    x1: grid.cols.at(-1) ?? 1,
    y1: grid.rows.at(-1) ?? 1,
  };
}

function binOf(edges: readonly number[], pos: number): number {
  for (let index = 0; index < edges.length - 1; index += 1) {
    if (pos < (edges[index + 1] ?? 1)) {
      return index;
    }
  }
  return Math.max(0, edges.length - 2);
}

/** Cell texts from the tokens whose centres fall into each cell, in reading order. */
function cellTexts(grid: TableGrid, tokens: readonly LayoutToken[]) {
  const rows = grid.rows.length - 1;
  const cols = grid.cols.length - 1;
  const buckets = new Map<string, LayoutToken[]>();
  for (const token of tokens) {
    const row = binOf(grid.rows, (token.y0 + token.y1) / 2);
    const col = binOf(grid.cols, (token.x0 + token.x1) / 2);
    const key = `${String(row)}:${String(col)}`;
    buckets.set(key, [...(buckets.get(key) ?? []), token]);
  }
  const cells: { row: number; col: number; text: string }[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const list = [...(buckets.get(`${String(row)}:${String(col)}`) ?? [])].sort(
        (a, b) => a.y0 - b.y0 || a.x0 - b.x0
      );
      cells.push({
        row,
        col,
        text: list
          .map((token) => token.text)
          .join(' ')
          .trim(),
      });
    }
  }
  return cells;
}

/**
 * Applies explicit boundaries to a table. Line evidence of a boundary that keeps its ordinal is
 * kept. Cell texts are re-read from the tokens; while the grid size is unchanged a text that differs
 * from what its cell read before is a manual edit and stays (`before`: tokens of the old frame).
 * Spans and row roles that no longer fit are dropped.
 */
export function tableWithGrid(
  base: DocumentRegionTableDto,
  grid: TableGrid,
  tokens: readonly LayoutToken[],
  before: readonly LayoutToken[] = tokens
): DocumentRegionTableDto {
  const rows = grid.rows.length - 1;
  const cols = grid.cols.length - 1;
  const oldRows = Math.max(0, base.rules.filter((rule) => rule.axis === 'row').length - 1);
  const oldCols = Math.max(0, base.rules.filter((rule) => rule.axis === 'col').length - 1);
  const sameSize = oldRows === rows && oldCols === cols && base.cells.length > 0;
  const lineOf = (axis: 'row' | 'col', ord: number) =>
    base.rules.find((rule) => rule.axis === axis && rule.ord === ord)?.line ?? 'unknown';
  const merges = base.merges.filter(
    (merge) => merge.row0 + merge.rowSpan <= rows && merge.col0 + merge.colSpan <= cols
  );
  return {
    ...base,
    headerRows: Math.min(base.headerRows, rows),
    footerRows: Math.min(base.footerRows, Math.max(0, rows - Math.min(base.headerRows, rows))),
    headerCols: Math.min(base.headerCols, cols),
    trailingHeaderCols: Math.min(base.trailingHeaderCols, cols),
    rowRoles: base.rowRoles.filter((entry) => entry.row < rows),
    rules: [
      ...grid.rows.map((pos, ord) => ({
        axis: 'row' as const,
        ord,
        pos,
        line: lineOf('row', ord),
      })),
      ...grid.cols.map((pos, ord) => ({
        axis: 'col' as const,
        ord,
        pos,
        line: lineOf('col', ord),
      })),
    ],
    merges: validTableMerges(merges, rows, cols) ? merges : [],
    cells: sameSize ? movedCells(base, grid, tokens, before) : cellTexts(grid, tokens),
  };
}

/** True when both tables have the same boundaries, apart from rounding on the way. */
export function sameGrid(a: DocumentRegionTableDto, b: DocumentRegionTableDto): boolean {
  const [left, right] = [gridOf(a), gridOf(b)];
  const same = (x: number[], y: number[]) =>
    x.length === y.length && x.every((pos, index) => Math.abs(pos - (y[index] ?? 0)) < 1e-4);
  return same(left.rows, right.rows) && same(left.cols, right.cols);
}

function movedCells(
  base: DocumentRegionTableDto,
  grid: TableGrid,
  tokens: readonly LayoutToken[],
  before: readonly LayoutToken[]
) {
  const at = (cell: { row: number; col: number }) => `${String(cell.row)}:${String(cell.col)}`;
  const read = new Map(cellTexts(gridOf(base), before).map((cell) => [at(cell), cell.text]));
  const next = new Map(cellTexts(grid, tokens).map((cell) => [at(cell), cell.text]));
  return base.cells.map((cell) => ({
    ...cell,
    text: cell.text === read.get(at(cell)) ? (next.get(at(cell)) ?? '') : cell.text,
  }));
}

function gridOf(table: DocumentRegionTableDto): TableGrid {
  const axis = (name: 'row' | 'col') =>
    table.rules
      .filter((rule) => rule.axis === name)
      .map((rule) => rule.pos)
      .sort((a, b) => a - b);
  return { rows: axis('row'), cols: axis('col') };
}
