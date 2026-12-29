// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentRegionTableDto, LayoutToken } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { ValidationError } from '../../../shared/domain/errors.js';
import { gridRect, padTableRect, parseGridLines, sameGrid, tableWithGrid } from './table-grid.js';

const lines = (rows: number[], cols: number[]) => [
  ...rows.map((pos) => ({ axis: 'row' as const, pos })),
  ...cols.map((pos) => ({ axis: 'col' as const, pos })),
];

function token(blockIndex: number, x: number, y: number, text: string): LayoutToken {
  return { blockIndex, page: 1, x0: x, y0: y, x1: x + 0.04, y1: y + 0.01, text };
}

const base: DocumentRegionTableDto = {
  tableType: 'line_items',
  headerRows: 1,
  footerRows: 1,
  headerCols: 0,
  trailingHeaderCols: 0,
  banded: false,
  rowRoles: [{ row: 1, role: 'section' }],
  rules: lines([0.1, 0.2, 0.3], [0.1, 0.5, 0.9]).map((line, index) => ({
    ...line,
    ord: line.axis === 'row' ? index : index - 3,
    line: 'thin' as const,
  })),
  merges: [{ row0: 0, col0: 0, rowSpan: 1, colSpan: 2 }],
  cells: [
    { row: 0, col: 0, text: 'Manuell' },
    { row: 0, col: 1, text: '' },
    { row: 1, col: 0, text: 'a' },
    { row: 1, col: 1, text: 'b' },
  ],
};

describe('padTableRect', () => {
  it('leaves half a line around the words and stays on the page', () => {
    const tokens = [token(1, 0.1, 0.002, 'Name'), token(2, 0.5, 0.2, 'Summe')];
    const rect = padTableRect({ x0: 0.1, y0: 0.002, x1: 0.54, y1: 0.21 }, tokens);
    expect(rect.x0).toBeCloseTo(0.095);
    expect(rect.y0).toBe(0);
    expect(rect.x1).toBeCloseTo(0.545);
    expect(rect.y1).toBeCloseTo(0.215);
  });
});

describe('parseGridLines', () => {
  it('sorts and de-duplicates boundaries', () => {
    expect(parseGridLines(lines([0.3, 0.1, 0.1005, 0.2], [0.9, 0.1]))).toEqual({
      rows: [0.1, 0.2, 0.3],
      cols: [0.1, 0.9],
    });
  });

  it('rejects an axis without both outer edges', () => {
    expect(() => parseGridLines(lines([0.1], [0.1, 0.9]))).toThrow(ValidationError);
  });

  it('frames the rectangle by the outer boundaries', () => {
    expect(gridRect(parseGridLines(lines([0.1, 0.3], [0.2, 0.8])))).toEqual({
      x0: 0.2,
      y0: 0.1,
      x1: 0.8,
      y1: 0.3,
    });
  });
});

describe('sameGrid', () => {
  it('sees a moved boundary but not rounding', () => {
    const at = (col: number) =>
      tableWithGrid(base, parseGridLines(lines([0.1, 0.2, 0.3], [0.1, col, 0.9])), []);
    expect(sameGrid(base, at(0.50001))).toBe(true);
    expect(sameGrid(base, at(0.51))).toBe(false);
  });
});

describe('tableWithGrid', () => {
  it('moving a boundary keeps the others, line evidence and edited cells', () => {
    const next = tableWithGrid(base, parseGridLines(lines([0.1, 0.25, 0.3], [0.1, 0.5, 0.9])), []);
    expect(next.rules.filter((r) => r.axis === 'row').map((r) => r.pos)).toEqual([0.1, 0.25, 0.3]);
    expect(next.rules.filter((r) => r.axis === 'col').map((r) => r.pos)).toEqual([0.1, 0.5, 0.9]);
    expect(next.rules.every((r) => r.line === 'thin')).toBe(true);
    expect(next.cells.find((c) => c.row === 0 && c.col === 0)?.text).toBe('Manuell');
    expect(next.merges).toEqual(base.merges);
  });

  it('moving a boundary moves the words with it, except in cells edited by hand', () => {
    const tokens = [
      token(1, 0.15, 0.12, 'Pos'),
      token(2, 0.44, 0.12, 'Preis'),
      token(3, 0.15, 0.22, 'a'),
      token(4, 0.44, 0.22, 'b'),
    ];
    const table: DocumentRegionTableDto = {
      ...base,
      cells: [
        { row: 0, col: 0, text: 'Pos Preis' },
        { row: 0, col: 1, text: '' },
        { row: 1, col: 0, text: 'Von Hand' },
        { row: 1, col: 1, text: '' },
      ],
    };
    const grid = parseGridLines(lines([0.1, 0.2, 0.3], [0.1, 0.4, 0.9]));
    expect(tableWithGrid(table, grid, tokens).cells.map((cell) => cell.text)).toEqual([
      'Pos',
      'Preis',
      'Von Hand',
      'b',
    ]);
  });

  it('adding a column re-reads cells from tokens and drops spans that no longer fit', () => {
    const tokens = [
      token(1, 0.15, 0.12, 'Pos'),
      token(2, 0.6, 0.12, 'Preis'),
      token(3, 0.8, 0.22, '9'),
    ];
    const next = tableWithGrid(
      base,
      parseGridLines(lines([0.1, 0.2, 0.3], [0.1, 0.5, 0.7, 0.9])),
      tokens
    );
    expect(next.cells).toHaveLength(6);
    expect(next.cells.find((c) => c.row === 0 && c.col === 1)?.text).toBe('Preis');
    expect(next.cells.find((c) => c.row === 1 && c.col === 2)?.text).toBe('9');
    expect(next.rules.find((r) => r.axis === 'col' && r.ord === 3)?.line).toBe('unknown');
  });

  it('removing a row clamps header, footer and row roles', () => {
    const next = tableWithGrid(base, parseGridLines(lines([0.1, 0.3], [0.1, 0.5, 0.9])), []);
    expect(next.headerRows).toBe(1);
    expect(next.footerRows).toBe(0);
    expect(next.rowRoles).toEqual([]);
  });
});
