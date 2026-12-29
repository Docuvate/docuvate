// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import type {
  ApplyTableCorrectionRequest,
  ApplyTableCorrectionResponse,
  DocumentCorrectionDto,
  DocumentRegionDto,
  DocumentRegionTableDto,
  LayoutToken,
  TableCorrectionOp,
  TableRuleLine,
} from '@docuvate/contracts';
import {
  canonicalRegionPayload,
  inferTableGrid,
  joinedTokenText,
  normalizeRect,
  snapRectToTokenHull,
  tokensInsideRect,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  DOCUMENT_REGION_REPOSITORY,
  DOCUMENT_REPOSITORY,
  type DocumentRegionRecord,
  type DocumentRegionRepository,
  type DocumentRepository,
} from '../../../shared/domain/ports.js';
import { layoutTokensFromIr, uniqueBlockIndexes } from '../domain/layout-tokens.js';
import { isUuid } from '../domain/parse-uuid.js';
import {
  emptyTable,
  gridRect,
  padTableRect,
  parseGridLines,
  sameGrid,
  tableWithGrid,
} from '../domain/table-grid.js';
import {
  serializeTableMerges,
  serializeTableStructure,
  withTableStructure,
} from '../domain/table-merges.js';

const UNKNOWN_LINE: TableRuleLine = 'unknown';

const TABLE_OPS = new Set<TableCorrectionOp>([
  'create',
  'set_headers',
  'set_grid',
  'edit_cell',
  'remove',
]);

function toCorrectionDto(
  input: {
    id: string;
    documentId: string;
    op: TableCorrectionOp;
    beforeRegionId: string | null;
    afterRegionId: string | null;
    oldValue: string | null;
    newValue: string | null;
  },
  createdAt: string
): DocumentCorrectionDto {
  return {
    id: input.id,
    documentId: input.documentId,
    kind: 'table',
    status: 'active',
    op: input.op,
    fieldKey: '',
    beforeRegionId: input.beforeRegionId,
    afterRegionId: input.afterRegionId,
    oldValue: input.oldValue,
    newValue: input.newValue,
    createdAt,
  };
}

function stripSuperseded(region: DocumentRegionRecord): DocumentRegionDto {
  return {
    id: region.id,
    documentId: region.documentId,
    page: region.page,
    shape: region.shape,
    role: region.role,
    x0: region.x0,
    y0: region.y0,
    x1: region.x1,
    y1: region.y1,
    irSha256: region.irSha256,
    needsReview: region.needsReview,
    blockIndexes: region.blockIndexes,
    table: region.table,
    createdAt: region.createdAt,
  };
}

function tableAttributes(
  table: DocumentRegionTableDto
): Record<string, string | number | boolean | null> {
  const cells = [...table.cells]
    .sort((left, right) => (left.row === right.row ? left.col - right.col : left.row - right.row))
    .map((cell) => `${String(cell.row)},${String(cell.col)}:${cell.text}`)
    .join('|');
  return {
    tableType: table.tableType,
    headerRows: table.headerRows,
    headerCols: table.headerCols,
    cells,
    // Only present when merges exist, so payloads of tables without spans stay unchanged.
    ...(table.merges.length > 0 ? { merges: serializeTableMerges(table.merges) } : {}),
    ...serializeTableStructure(table),
  };
}

function cloneTable(table: DocumentRegionTableDto): DocumentRegionTableDto {
  return {
    tableType: table.tableType,
    headerRows: table.headerRows,
    footerRows: table.footerRows,
    headerCols: table.headerCols,
    trailingHeaderCols: table.trailingHeaderCols,
    banded: table.banded,
    rowRoles: table.rowRoles.map((entry) => ({ ...entry })),
    rules: table.rules.map((rule) => ({ ...rule })),
    merges: table.merges.map((merge) => ({ ...merge })),
    cells: table.cells.map((cell) => ({ ...cell })),
  };
}

@Injectable()
export class ApplyTableCorrectionUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(DOCUMENT_REGION_REPOSITORY) private readonly regions: DocumentRegionRepository,
    private readonly authorization: DocumentAuthorizationService
  ) {}

  async execute(
    documentId: string,
    userId: string,
    subject: AuthorizationSubject,
    body: ApplyTableCorrectionRequest
  ): Promise<ApplyTableCorrectionResponse> {
    if (!isUuid(body.id)) {
      throw new ValidationError('documents.correctionIdInvalid');
    }
    if (!TABLE_OPS.has(body.op)) {
      throw new ValidationError('documents.correctionOpInvalid');
    }
    const doc = await this.documents.findByIdForUser(documentId, userId);
    if (!doc) {
      throw new NotFoundError('Document');
    }
    await this.authorization.assert(subject, 'document:write', doc);

    const snapshot = await this.regions.findLayoutIrSnapshot(documentId, userId);
    const tokens = snapshot ? layoutTokensFromIr(snapshot.ir) : [];
    const existing = body.beforeRegionId
      ? await this.regions.findRegionById(documentId, body.beforeRegionId)
      : null;
    if (existing && existing.role !== 'table') {
      throw new ValidationError('documents.tableRegionRequired');
    }

    const resolved = this.resolveSelection(body, existing, tokens);
    if (body.op === 'create' && resolved.tokens.length === 0 && !body.gridLines) {
      throw new ValidationError('documents.tableRegionEmpty');
    }
    const before = existing
      ? tokensInsideRect(
          tokens.filter((token) => token.page === existing.page),
          existing
        )
      : [];
    const nextTable = this.nextTable(body, existing, resolved.tokens, resolved.rect, before);
    const beforePayload = existing
      ? canonicalRegionPayload({
          role: 'table',
          page: existing.page,
          rect: { x0: existing.x0, y0: existing.y0, x1: existing.x1, y1: existing.y1 },
          blockIndexes: existing.blockIndexes,
          attributes: tableAttributes(existing.table ?? emptyTable()),
        })
      : canonicalRegionPayload({
          role: 'table',
          page: 1,
          rect: { x0: 0, y0: 0, x1: 0.001, y1: 0.001 },
          blockIndexes: [],
          attributes: tableAttributes(emptyTable()),
        });
    const afterPayload =
      body.op === 'remove'
        ? canonicalRegionPayload({
            role: 'table',
            page: existing?.page ?? 1,
            rect: existing
              ? { x0: existing.x0, y0: existing.y0, x1: existing.x1, y1: existing.y1 }
              : { x0: 0, y0: 0, x1: 0.001, y1: 0.001 },
            blockIndexes: [],
            attributes: tableAttributes(emptyTable()),
          })
        : canonicalRegionPayload({
            role: 'table',
            page: resolved.page,
            rect: resolved.rect,
            blockIndexes: uniqueBlockIndexes(resolved.tokens),
            attributes: tableAttributes(nextTable),
          });
    // The payloads hold no boundaries, and a moved one may leave every word in its cell.
    const sameLines =
      body.op === 'remove' || !existing?.table || sameGrid(existing.table, nextTable);
    if (beforePayload === afterPayload && sameLines) {
      return {
        noChange: true,
        correction: null,
        region: existing ? stripSuperseded(existing) : null,
      };
    }

    let afterRegion: DocumentRegionRecord | null = null;
    if (body.op !== 'remove') {
      afterRegion = await this.regions.insertRegion({
        id: randomUUID(),
        documentId,
        page: resolved.page,
        shape: body.shape === 'polygon' ? 'polygon' : 'rect',
        role: 'table',
        x0: resolved.rect.x0,
        y0: resolved.rect.y0,
        x1: resolved.rect.x1,
        y1: resolved.rect.y1,
        // Without a layout (recognition failed or still running) the region keeps its drawn place
        // and is bound to words once a layout arrives.
        irSha256: snapshot?.irSha256 ?? '',
        blockIndexes: uniqueBlockIndexes(resolved.tokens),
        boundText: joinedTokenText(resolved.tokens),
        table: nextTable,
      });
      if (existing) {
        await this.regions.supersedeRegion(existing.id, afterRegion.id);
      }
    } else if (existing) {
      await this.regions.supersedeRegion(existing.id, null);
    }

    const oldValue = existing
      ? JSON.stringify(tableAttributes(existing.table ?? emptyTable()))
      : null;
    const newValue = body.op === 'remove' ? null : JSON.stringify(tableAttributes(nextTable));
    const inserted = await this.regions.insertTableCorrection({
      id: body.id,
      userId,
      documentId,
      op: body.op,
      beforeRegionId: existing?.id ?? null,
      afterRegionId: afterRegion?.id ?? null,
      oldValue,
      newValue,
    });
    if (!inserted) {
      const replay = body.beforeRegionId
        ? await this.regions.findRegionById(documentId, body.beforeRegionId)
        : afterRegion;
      return {
        noChange: false,
        correction: toCorrectionDto(
          {
            id: body.id,
            documentId,
            op: body.op,
            beforeRegionId: existing?.id ?? null,
            afterRegionId: afterRegion?.id ?? replay?.id ?? null,
            oldValue,
            newValue,
          },
          new Date().toISOString()
        ),
        region: replay
          ? stripSuperseded(replay)
          : afterRegion
            ? stripSuperseded(afterRegion)
            : null,
      };
    }

    const region = afterRegion
      ? stripSuperseded(afterRegion)
      : body.op === 'remove'
        ? null
        : existing
          ? stripSuperseded(existing)
          : null;
    return {
      noChange: false,
      correction: toCorrectionDto(
        {
          id: body.id,
          documentId,
          op: body.op,
          beforeRegionId: existing?.id ?? null,
          afterRegionId: afterRegion?.id ?? null,
          oldValue,
          newValue,
        },
        new Date().toISOString()
      ),
      region,
    };
  }

  private resolveSelection(
    body: ApplyTableCorrectionRequest,
    existing: DocumentRegionRecord | null,
    tokens: LayoutToken[]
  ): {
    page: number;
    rect: { x0: number; y0: number; x1: number; y1: number };
    tokens: LayoutToken[];
  } {
    const page = body.page ?? existing?.page ?? 1;
    const pageTokens = tokens.filter((token) => token.page === page);
    if (body.gridLines && (body.op === 'create' || body.op === 'set_grid')) {
      // Explicit boundaries are authoritative: the rectangle is their outer frame, not a hull.
      const rect = gridRect(parseGridLines(body.gridLines));
      return { page, rect, tokens: tokensInsideRect(pageTokens, rect) };
    }
    if (existing && body.x0 == null && body.blockIndexes == null) {
      // Editing a cell or the headers does not move the table.
      const rect = { x0: existing.x0, y0: existing.y0, x1: existing.x1, y1: existing.y1 };
      return { page: existing.page, rect, tokens: tokensInsideRect(pageTokens, rect) };
    }
    // Prefer the drawn rectangle so word-level tokens that share a blockIndex are not
    // expanded back to the whole IR run (e.g. selecting "Provadis" must not re-include "©").
    const drawn = normalizeRect({
      x0: body.x0 ?? existing?.x0 ?? 0,
      y0: body.y0 ?? existing?.y0 ?? 0,
      x1: body.x1 ?? existing?.x1 ?? 0,
      y1: body.y1 ?? existing?.y1 ?? 0,
    });
    if (drawn) {
      const selected = tokensInsideRect(pageTokens, drawn);
      const hull = snapRectToTokenHull(selected);
      const snapped = hull ? padTableRect(hull, selected) : drawn;
      return { page, rect: snapped, tokens: selected };
    }
    if (body.blockIndexes && body.blockIndexes.length > 0) {
      const selected = pageTokens.filter((token) => body.blockIndexes?.includes(token.blockIndex));
      const hull = snapRectToTokenHull(selected);
      if (hull) {
        return { page, rect: padTableRect(hull, selected), tokens: selected };
      }
    }
    if (existing) {
      return {
        page: existing.page,
        rect: { x0: existing.x0, y0: existing.y0, x1: existing.x1, y1: existing.y1 },
        tokens: pageTokens.filter((token) => existing.blockIndexes.includes(token.blockIndex)),
      };
    }
    if (body.op === 'set_headers' || body.op === 'edit_cell' || body.op === 'remove') {
      return { page: 1, rect: { x0: 0, y0: 0, x1: 0.001, y1: 0.001 }, tokens: [] };
    }
    throw new ValidationError('documents.selectionRequired');
  }

  private nextTable(
    body: ApplyTableCorrectionRequest,
    existing: DocumentRegionRecord | null,
    tokens: LayoutToken[],
    rect: { x0: number; y0: number; x1: number; y1: number },
    before: LayoutToken[]
  ): DocumentRegionTableDto {
    if (body.op === 'set_grid' && !body.gridLines) {
      throw new ValidationError('documents.tableStructureInvalid');
    }
    const inferred = this.nextTableStructure(body, existing, tokens, rect);
    const table = body.gridLines
      ? tableWithGrid(inferred, parseGridLines(body.gridLines), tokens, before)
      : inferred;
    const structural = body.op === 'create' || body.op === 'set_headers' || body.op === 'set_grid';
    return structural ? withTableStructure(table, body) : table;
  }

  private nextTableStructure(
    body: ApplyTableCorrectionRequest,
    existing: DocumentRegionRecord | null,
    tokens: LayoutToken[],
    rect: { x0: number; y0: number; x1: number; y1: number }
  ): DocumentRegionTableDto {
    if (body.op === 'create' || !existing?.table) {
      const inferred = inferTableGrid(tokens, rect);
      const headerRows = body.headerRows ?? inferred.headerRows;
      const rows = Math.max(1, inferred.rules.filter((rule) => rule.axis === 'row').length - 1);
      // Inferred bands are text evidence only; drop them when explicit headers leave no room.
      const footerRows = headerRows + inferred.footerRows <= rows ? inferred.footerRows : 0;
      return {
        tableType: body.tableType ?? (inferred.headerRows > 0 ? 'line_items' : 'other'),
        headerRows,
        footerRows,
        headerCols: body.headerCols ?? inferred.headerCols,
        trailingHeaderCols: 0,
        banded: false,
        rowRoles: inferred.rowRoles.filter(
          (entry) => entry.row >= headerRows && entry.row < rows - footerRows
        ),
        // No ruling evidence in the layout IR yet, so lines start as unknown.
        rules: inferred.rules.map((rule) => ({ ...rule, line: UNKNOWN_LINE })),
        merges: [],
        cells: inferred.cells,
      };
    }
    const next = cloneTable(existing.table);
    if (body.tableType) {
      next.tableType = body.tableType;
    }
    if (body.op === 'set_headers') {
      if (body.headerRows != null) {
        next.headerRows = Math.max(0, body.headerRows);
      }
      if (body.headerCols != null) {
        next.headerCols = Math.max(0, body.headerCols);
      }
    }
    if (body.op === 'edit_cell' && body.cell) {
      const match = next.cells.find(
        (cell) => cell.row === body.cell?.row && cell.col === body.cell.col
      );
      if (match) {
        match.text = body.cell.text;
      } else {
        next.cells.push({ row: body.cell.row, col: body.cell.col, text: body.cell.text });
      }
    }
    return next;
  }
}
