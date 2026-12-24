// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

export interface LabelSetPaper {
  documentId: string;
  pageRatio: number;
  pageCount: number;
  blocks: ExtractionBlock[];
}

/** Pages the matcher reads, and blocks per document sent at most. */
const PAGES = 2;
const MOST_BLOCKS = 600;
const A4_RATIO = 1.414;

/** Documents without a label of their own, as the label matcher reads them. */
@Injectable()
export class PgLabelSetPapersRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  /** The newest `limit` ready documents without a label, or `documentId` alone if it has none. */
  unlabelled(tenantId: string, limit: number, documentId?: string): Promise<LabelSetPaper[]> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `WITH papers AS (
           SELECT d.id, d.created_at FROM documents d
            WHERE d.user_id = $1 AND ($3::uuid IS NULL OR d.id = $3::uuid)
              AND ($3::uuid IS NOT NULL OR d.status = 'ready')
              AND NOT EXISTS (
                SELECT 1 FROM document_tags dt JOIN tags t ON t.id = dt.tag_id
                 WHERE dt.document_id = d.id AND NOT t.is_inbox)
            ORDER BY d.created_at DESC LIMIT $2
         )
         SELECT p.id, b.page, b.x, b.y, b.width, b.height, b.text,
                (SELECT s.height_pt / NULLIF(s.width_pt, 0) FROM document_layout_ir_pages s
                  WHERE s.document_id = p.id ORDER BY s.page LIMIT 1) AS ratio,
                (SELECT max(m.page) FROM document_extraction_blocks m
                  WHERE m.document_id = p.id) AS pages
           FROM papers p
           JOIN LATERAL (
             SELECT * FROM document_extraction_blocks x
              WHERE x.document_id = p.id AND x.page <= $4 ORDER BY x.position LIMIT $5
           ) b ON true
          ORDER BY p.created_at DESC, p.id, b.position`,
        [tenantId, limit, documentId ?? null, PAGES, MOST_BLOCKS]
      );
      const papers = new Map<string, LabelSetPaper>();
      for (const row of result.rows) {
        const id = parseString(row.id);
        const paper = papers.get(id) ?? {
          documentId: id,
          pageRatio: parseNumber(row.ratio, A4_RATIO),
          pageCount: parseNumber(row.pages, 1),
          blocks: [],
        };
        paper.blocks.push({
          page: parseNumber(row.page),
          x: parseNumber(row.x),
          y: parseNumber(row.y),
          width: parseNumber(row.width),
          height: parseNumber(row.height),
          text: parseString(row.text),
        });
        papers.set(id, paper);
      }
      return [...papers.values()];
    });
  }
}
