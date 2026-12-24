// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { INSTALLATION_TENANT_ID } from '../../src/modules/auth/domain/installation.constants.js';
import { ApplyBlockCorrectionUseCase } from '../../src/modules/document-regions/application/apply-block-correction.use-case.js';
import { ApplyFieldCorrectionUseCase } from '../../src/modules/document-regions/application/apply-field-correction.use-case.js';
import { ApplyTableCorrectionUseCase } from '../../src/modules/document-regions/application/apply-table-correction.use-case.js';
import { hashLayoutIrHex } from '../../src/modules/document-regions/domain/ir-hash.js';
import { layoutTokensFromIr } from '../../src/modules/document-regions/domain/layout-tokens.js';
import { PgDocumentRegionRepository } from '../../src/modules/document-regions/infrastructure/pg-document-region.repository.js';
import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { PgExtractionFieldFeedbackRepository } from '../../src/modules/extraction-feedback/infrastructure/pg-extraction-field-feedback.repository.js';
import { DocumentAuthorizationService } from '../../src/shared/application/document-authorization.service.js';
import type {
  AuthorizationPort,
  AuthorizationSubject,
} from '../../src/shared/domain/authorization.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

function sampleIr(text: string) {
  return {
    version: 1,
    pages: [
      {
        page: 1,
        widthPt: 595,
        heightPt: 842,
        blocks: [
          {
            page: 1,
            x: 0.2,
            y: 0.3,
            width: 0.12,
            height: 0.04,
            text,
            blockIndex: 4,
          },
          {
            page: 1,
            x: 0.7,
            y: 0.8,
            width: 0.1,
            height: 0.03,
            text: 'Ende',
            blockIndex: 9,
          },
        ],
      },
    ],
  };
}

describe('document regions (Testcontainers Postgres)', () => {
  const pool = getIntegrationPool();
  let userId: string;
  const documentId = randomUUID();
  let regions: PgDocumentRegionRepository;

  beforeAll(async () => {
    userId = newIsolationUserId();
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, { id: userId, name: 'R', email: `${userId}@example.test` });
    } finally {
      client.release();
    }
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, mime_type, storage_key, status)
       VALUES ($1, $2, 'regions.pdf', 'application/pdf', 'k', 'ready')`,
      [documentId, userId]
    );
    const ir = sampleIr('208,82 €');
    await pool.query(
      `INSERT INTO document_layout_ir (document_id, version, ir, ir_sha256)
       VALUES ($1, 1, $2::jsonb, decode($3, 'hex'))`,
      [documentId, JSON.stringify(ir), hashLayoutIrHex(ir)]
    );
    regions = new PgDocumentRegionRepository(pool);
  }, 60_000);

  afterAll(async () => {
    await deleteSyntheticUser(pool, userId);
    await closeIntegrationPool();
  });

  it('stores a field region and remaps tokens by geometry after a new IR', async () => {
    const first = await regions.insertRegion({
      id: randomUUID(),
      documentId,
      page: 1,
      shape: 'rect',
      role: 'field',
      x0: 0.2,
      y0: 0.3,
      x1: 0.32,
      y1: 0.34,
      irSha256: hashLayoutIrHex(sampleIr('208,82 €')),
      blockIndexes: [4],
      boundText: '208,82 €',
      fieldKey: 'global:nachzahlung',
      valueOverride: '208,82 €',
    });
    expect(first.blockIndexes).toEqual([4]);

    const nextIr = sampleIr('210,00 €');
    const nextHash = hashLayoutIrHex(nextIr);
    await regions.remapActiveRegions(documentId, layoutTokensFromIr(nextIr), nextHash);
    const remapped = await regions.findActiveFieldRegion(documentId, 'global:nachzahlung');
    expect(remapped?.needsReview).toBe(true);
    expect(remapped?.blockIndexes).toEqual([4]);
    expect(remapped?.irSha256).toBe(nextHash);
  });

  it('stores a table region with header rows, merged cells and cell texts', async () => {
    const created = await regions.insertRegion({
      id: randomUUID(),
      documentId,
      page: 1,
      shape: 'rect',
      role: 'table',
      x0: 0.1,
      y0: 0.1,
      x1: 0.6,
      y1: 0.4,
      irSha256: hashLayoutIrHex(sampleIr('208,82 €')),
      blockIndexes: [4, 9],
      boundText: 'Item Qty',
      table: {
        tableType: 'line_items',
        headerRows: 1,
        footerRows: 0,
        headerCols: 0,
        trailingHeaderCols: 0,
        banded: false,
        rowRoles: [],
        rules: [
          { axis: 'row', ord: 0, pos: 0.1, line: 'unknown' },
          { axis: 'row', ord: 1, pos: 0.25, line: 'unknown' },
          { axis: 'row', ord: 2, pos: 0.4, line: 'unknown' },
          { axis: 'col', ord: 0, pos: 0.1, line: 'unknown' },
          { axis: 'col', ord: 1, pos: 0.35, line: 'unknown' },
          { axis: 'col', ord: 2, pos: 0.6, line: 'unknown' },
        ],
        merges: [{ row0: 1, col0: 0, rowSpan: 1, colSpan: 2 }],
        cells: [
          { row: 0, col: 0, text: 'Item' },
          { row: 0, col: 1, text: 'Qty' },
          { row: 1, col: 0, text: 'Widget A' },
          { row: 1, col: 1, text: '2' },
        ],
      },
    });
    expect(created.table?.headerRows).toBe(1);
    expect(created.table?.cells).toHaveLength(4);
    const listed = await regions.listActiveRegions(documentId, 'table');
    expect(
      listed.some((region) => region.id === created.id && region.table?.cells[0]?.text === 'Item')
    ).toBe(true);
    const stored = listed.find((region) => region.id === created.id);
    expect(stored?.table?.merges).toEqual([{ row0: 1, col0: 0, rowSpan: 1, colSpan: 2 }]);
  });

  it('round-trips footer, right index, row roles, banding and line evidence', async () => {
    const rows = 4;
    const cols = 3;
    const created = await regions.insertRegion({
      id: randomUUID(),
      documentId,
      page: 1,
      shape: 'rect',
      role: 'table',
      x0: 0.1,
      y0: 0.1,
      x1: 0.6,
      y1: 0.5,
      irSha256: hashLayoutIrHex(sampleIr('208,82 €')),
      blockIndexes: [4],
      boundText: 'Synthetic',
      table: {
        tableType: 'line_items',
        headerRows: 1,
        footerRows: 1,
        headerCols: 0,
        trailingHeaderCols: 1,
        banded: true,
        rowRoles: [{ row: 1, role: 'section' }],
        rules: [
          ...Array.from({ length: rows + 1 }, (_, ord) => ({
            axis: 'row' as const,
            ord,
            pos: 0.1 + ord * 0.1,
            line: ord === 1 ? ('thick' as const) : ('thin' as const),
          })),
          ...Array.from({ length: cols + 1 }, (_, ord) => ({
            axis: 'col' as const,
            ord,
            pos: 0.1 + ord * 0.15,
            line: 'none' as const,
          })),
        ],
        merges: [{ row0: 1, col0: 0, rowSpan: 1, colSpan: 3 }],
        cells: [{ row: 1, col: 0, text: 'Abschnitt A' }],
      },
    });
    const listed = await regions.listActiveRegions(documentId, 'table');
    const stored = listed.find((region) => region.id === created.id)?.table;
    expect(stored).toMatchObject({
      footerRows: 1,
      trailingHeaderCols: 1,
      banded: true,
      rowRoles: [{ row: 1, role: 'section' }],
    });
    expect(stored?.rules.find((rule) => rule.axis === 'row' && rule.ord === 1)?.line).toBe('thick');
    expect(
      stored?.rules.filter((rule) => rule.axis === 'col').every((rule) => rule.line === 'none')
    ).toBe(true);
  });

  describe('editor corrections (manual structure)', () => {
    const subject = (): AuthorizationSubject => ({
      kind: 'user',
      id: userId,
      tenantId: INSTALLATION_TENANT_ID,
      roles: [],
      claims: ['document:read', 'document:write'],
    });
    const documents = new PgDocumentRepository(pool);
    const authorization = new DocumentAuthorizationService({
      authorize: () => Promise.resolve('allow'),
    } satisfies AuthorizationPort);

    it('creates, moves and removes a heading block; each change supersedes the last', async () => {
      const blocks = new ApplyBlockCorrectionUseCase(documents, regions, authorization);
      const created = await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        page: 1,
        x0: 0.1,
        y0: 0.1,
        x1: 0.5,
        y1: 0.14,
        blockType: 'heading',
        headingLevel: 1,
      });
      expect(created.region?.role).toBe('block');
      expect(created.region?.block).toEqual({ blockType: 'heading', headingLevel: 1 });
      expect(created.correction?.kind).toBe('block');

      const moved = await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'reanchor',
        beforeRegionId: created.region?.id ?? null,
        x0: 0.1,
        y0: 0.2,
        x1: 0.5,
        y1: 0.24,
      });
      expect(moved.region?.y0).toBeCloseTo(0.2, 5);
      expect(moved.region?.block?.headingLevel).toBe(1);
      const active = await regions.listActiveRegions(documentId, 'block');
      expect(active.map((r) => r.id)).toEqual([moved.region?.id]);

      const same = await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'reanchor',
        beforeRegionId: moved.region?.id ?? null,
      });
      expect(same.noChange).toBe(true);

      await expect(
        blocks.execute(documentId, userId, subject(), {
          id: randomUUID(),
          op: 'reanchor',
          beforeRegionId: created.region?.id ?? null,
          y0: 0.5,
          y1: 0.6,
        })
      ).rejects.toThrow();

      const removed = await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'remove',
        beforeRegionId: moved.region?.id ?? null,
      });
      expect(removed.region).toBeNull();
      expect(await regions.listActiveRegions(documentId, 'block')).toEqual([]);
    });

    it('remembers a dismissed table across a new analysis until it is brought back', async () => {
      const blocks = new ApplyBlockCorrectionUseCase(documents, regions, authorization);
      const dismissed = await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'dismiss',
        page: 1,
        x0: 0,
        y0: 0,
        x1: 1,
        y1: 1,
        blockType: 'table',
      });
      expect(dismissed.region?.role).toBe('ignore');
      expect(dismissed.region?.table).toBeDefined();

      const nextIr = sampleIr('Neuer Text');
      await regions.remapActiveRegions(
        documentId,
        layoutTokensFromIr(nextIr),
        hashLayoutIrHex(nextIr)
      );
      const [kept] = await regions.listActiveRegions(documentId, 'ignore');
      expect([kept.x0, kept.y0, kept.x1, kept.y1]).toEqual([0, 0, 1, 1]);

      await expect(
        blocks.execute(documentId, userId, subject(), {
          id: randomUUID(),
          op: 'create',
          page: 1,
          x0: 0,
          y0: 0,
          x1: 1,
          y1: 1,
          blockType: 'table',
        })
      ).rejects.toThrow();

      await blocks.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'remove',
        beforeRegionId: dismissed.region?.id ?? null,
      });
      expect(await regions.listActiveRegions(documentId, 'ignore')).toEqual([]);
    });

    it('keeps the frame of a table when its headers and cells are edited', async () => {
      const tables = new ApplyTableCorrectionUseCase(documents, regions, authorization);
      const created = await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        page: 1,
        gridLines: [
          { axis: 'row', pos: 0.25 },
          { axis: 'row', pos: 0.4 },
          { axis: 'col', pos: 0.15 },
          { axis: 'col', pos: 0.4 },
        ],
      });
      const edited = await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'edit_cell',
        beforeRegionId: created.region?.id ?? null,
        cell: { row: 0, col: 0, text: 'x' },
      });
      expect(edited.region?.y0).toBeCloseTo(0.25, 5);
      expect(edited.region?.y1).toBeCloseTo(0.4, 5);
      await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'remove',
        beforeRegionId: edited.region?.id ?? null,
      });
    });

    it('sets explicit table boundaries without rescaling the others', async () => {
      const tables = new ApplyTableCorrectionUseCase(documents, regions, authorization);
      const gridLines = [
        { axis: 'row' as const, pos: 0.28 },
        { axis: 'row' as const, pos: 0.32 },
        { axis: 'row' as const, pos: 0.36 },
        { axis: 'col' as const, pos: 0.15 },
        { axis: 'col' as const, pos: 0.4 },
        { axis: 'col' as const, pos: 0.85 },
      ];
      const created = await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        page: 1,
        gridLines,
      });
      const table = created.region?.table;
      expect(created.region?.x0).toBeCloseTo(0.15, 5);
      expect(created.region?.x1).toBeCloseTo(0.85, 5);
      expect(table?.rules.filter((r) => r.axis === 'col').map((r) => r.pos)).toEqual([
        0.15, 0.4, 0.85,
      ]);
      expect(table?.cells.find((c) => c.row === 0 && c.col === 0)?.text).toBe('208,82 €');

      const moved = await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'set_grid',
        beforeRegionId: created.region?.id ?? null,
        gridLines: [...gridLines.slice(0, 5), { axis: 'col', pos: 0.95 }],
      });
      const cols = moved.region?.table?.rules.filter((r) => r.axis === 'col').map((r) => r.pos);
      expect(cols).toEqual([0.15, 0.4, 0.95]);
      expect(moved.region?.x1).toBeCloseTo(0.95, 5);
      expect(moved.region?.table?.rules.filter((r) => r.axis === 'row').map((r) => r.pos)).toEqual([
        0.28, 0.32, 0.36,
      ]);
      await tables.execute(documentId, userId, subject(), {
        id: randomUUID(),
        op: 'remove',
        beforeRegionId: moved.region?.id ?? null,
      });
    });

    it('keeps a moved or resized field marking as drawn, and its value while the words stay', async () => {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, mime_type, storage_key, status)
         VALUES ($1, $2, 'move.pdf', 'application/pdf', 'k3', 'ready')`,
        [id, userId]
      );
      const ir = sampleIr('Docuvate Businessplan');
      await pool.query(
        `INSERT INTO document_layout_ir (document_id, version, ir, ir_sha256)
         VALUES ($1, 1, $2::jsonb, decode($3, 'hex'))`,
        [id, JSON.stringify(ir), hashLayoutIrHex(ir)]
      );
      const fields = new ApplyFieldCorrectionUseCase(
        documents,
        regions,
        new PgExtractionFieldFeedbackRepository(pool),
        authorization
      );
      const put = async (
        op: 'create' | 'reanchor',
        box: { x0: number; y0: number; x1: number; y1: number },
        valueOverride?: string
      ) => {
        const res = await fields.execute(id, userId, subject(), {
          id: randomUUID(),
          op,
          fieldKey: 'global:firma',
          page: 1,
          ...box,
          valueOverride,
        });
        for (const edge of ['x0', 'y0', 'x1', 'y1'] as const) {
          expect(res.region?.[edge]).toBeCloseTo(box[edge], 5);
        }
        const doc = await documents.findByIdForUser(id, userId);
        return doc?.extraction?.fields.find((f) => f.key === 'global:firma')?.value;
      };
      // The value was typed by hand and differs from the printed word.
      const box = { x0: 0.2, y0: 0.3, x1: 0.25, y1: 0.34 };
      expect(await put('create', box, 'Docuvate GmbH')).toBe('Docuvate GmbH');
      expect(await put('reanchor', { ...box, x0: 0.19, y0: 0.29 })).toBe('Docuvate GmbH');
      const wide = { x0: 0.19, y0: 0.29, x1: 0.35, y1: 0.35 };
      expect(await put('reanchor', wide)).toBe('Docuvate Businessplan');
      // Undo brings back the place together with its value.
      expect(await put('reanchor', box, 'Docuvate GmbH')).toBe('Docuvate GmbH');
      expect(await put('reanchor', wide)).toBe('Docuvate Businessplan');

      // A new analysis reads the words again but leaves the marking where the person put it.
      await regions.remapActiveRegions(id, layoutTokensFromIr(ir), hashLayoutIrHex(ir));
      const kept = await regions.findActiveFieldRegion(id, 'global:firma');
      expect(kept?.x1).toBeCloseTo(0.35, 5);
    });

    it('saves manual fields and tables of a document without a recognized layout', async () => {
      const bareId = randomUUID();
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, mime_type, storage_key, status)
         VALUES ($1, $2, 'todos.txt', 'text/plain', 'k2', 'failed')`,
        [bareId, userId]
      );
      const fields = new ApplyFieldCorrectionUseCase(
        documents,
        regions,
        new PgExtractionFieldFeedbackRepository(pool),
        authorization
      );
      const drawn = { page: 1, x0: 0.1, y0: 0.2, x1: 0.4, y1: 0.24 };
      const field = await fields.execute(bareId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        fieldKey: 'global:nachzahlung',
        valueOverride: '99,00 €',
        ...drawn,
      });
      expect(field.region).toMatchObject({ ...drawn, irSha256: '' });
      await fields.execute(bareId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        fieldKey: 'global:vorauszahlung',
        valueOverride: '50,00 €',
        ...drawn,
        y0: 0.3,
        y1: 0.34,
      });
      const tables = new ApplyTableCorrectionUseCase(documents, regions, authorization);
      const table = await tables.execute(bareId, userId, subject(), {
        id: randomUUID(),
        op: 'create',
        page: 1,
        gridLines: [
          { axis: 'row', pos: 0.5 },
          { axis: 'row', pos: 0.6 },
          { axis: 'col', pos: 0.1 },
          { axis: 'col', pos: 0.9 },
        ],
      });
      expect(table.region?.role).toBe('table');

      // A layout that arrives later binds the region to words but keeps the typed value.
      const ir = sampleIr('208,82 €');
      await regions.remapActiveRegions(bareId, layoutTokensFromIr(ir), hashLayoutIrHex(ir));
      const kept = await regions.findActiveFieldRegion(bareId, 'global:nachzahlung');
      expect(kept?.field?.valueOverride).toBe('99,00 €');
      expect(kept?.x0).toBeCloseTo(0.1, 5);
      const stored = (await documents.findByIdForUser(bareId, userId))?.extraction?.fields ?? [];
      expect(stored.map((f) => [f.key, f.value, f.userConfirmed]).sort()).toEqual([
        ['global:nachzahlung', '99,00 €', true],
        ['global:vorauszahlung', '50,00 €', true],
      ]);
    });
  });
});
