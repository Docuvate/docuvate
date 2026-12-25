// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentFieldValuesPageDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { DOCUMENT_TITLE_SQL } from '../../../shared/infrastructure/database/document-title.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

export interface DocumentBaseRow {
  id: string;
  title: string;
  folder_id: string | null;
  label_ids: string[];
}

export interface StoredValueRow {
  document_id: string;
  storage_key: string;
  text: string;
  date: string | null;
  numeric: number | null;
  confidence: number | null;
  confirmed: boolean;
}

export function valuesByDocument(rows: readonly StoredValueRow[]): Map<string, StoredValueRow[]> {
  const out = new Map<string, StoredValueRow[]>();
  for (const row of rows) {
    const list = out.get(row.document_id);
    if (list) list.push(row);
    else out.set(row.document_id, [row]);
  }
  return out;
}

const VALUES = `SELECT v.document_id, v.field_storage_key AS storage_key,
       COALESCE(v.value_text, '') AS text, to_char(v.value_date, 'YYYY-MM-DD') AS date,
       v.value_numeric::float8 AS numeric, v.confidence::float8 AS confidence,
       COALESCE(v.user_confirmed, false) AS confirmed
  FROM document_field_values v
 WHERE v.document_id = ANY($1::uuid[])`;

/** Documents with their labels and current values, read in bulk. */
@Injectable()
export class PgDocumentFactsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  /** Current values of all documents, page by page (keyset on the document id). */
  async valuesPage(
    tenantId: string,
    after: string | null,
    limit: number
  ): Promise<DocumentFieldValuesPageDto> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const docs = await client.query<{ id: string; pages: number | null }>(
        `SELECT d.id,
                (SELECT NULLIF(count(*), 0)::int FROM document_layout_ir_pages p
                  WHERE p.document_id = d.id)
                  AS pages
           FROM documents d
          WHERE d.user_id = $1 AND ($2::uuid IS NULL OR d.id > $2::uuid)
          ORDER BY d.id LIMIT $3`,
        [tenantId, after, limit + 1]
      );
      const page = docs.rows.slice(0, limit);
      const values = await client.query<StoredValueRow>(VALUES, [page.map((d) => d.id)]);
      const byDoc = valuesByDocument(values.rows);
      return {
        items: page.map((d) => ({
          documentId: d.id,
          pageCount: d.pages,
          fields: (byDoc.get(d.id) ?? []).map((v) => ({
            key: v.storage_key,
            value: v.text,
            confidence: v.confidence,
            userConfirmed: v.confirmed,
          })),
        })),
        nextAfter: docs.rows.length > limit ? (page.at(-1)?.id ?? null) : null,
      };
    });
  }

  /** Analysed documents that at least one of these automations has not handled yet, by id. */
  async unhandled(
    tenantId: string,
    automationIds: readonly string[],
    limit: number,
    after: string | null = null
  ): Promise<DocumentBaseRow[]> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<DocumentBaseRow>(
        `SELECT d.id, ${DOCUMENT_TITLE_SQL} AS title, d.folder_id,
                ARRAY(SELECT dt.tag_id::text FROM document_tags dt WHERE dt.document_id = d.id)
                  AS label_ids
           FROM documents d
          WHERE d.user_id = $1 AND d.status = 'ready' AND ($4::uuid IS NULL OR d.id > $4::uuid)
            AND (SELECT count(*) FROM automation_runs r
                  WHERE r.document_id = d.id AND r.automation_id = ANY($2::uuid[]))
                < cardinality($2::uuid[])
          ORDER BY d.id LIMIT $3`,
        [tenantId, [...automationIds], limit, after]
      );
      return result.rows;
    });
  }

  async base(tenantId: string, documentId: string): Promise<DocumentBaseRow | null> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<DocumentBaseRow>(
        `SELECT d.id, ${DOCUMENT_TITLE_SQL} AS title, d.folder_id,
                ARRAY(SELECT dt.tag_id::text FROM document_tags dt WHERE dt.document_id = d.id)
                  AS label_ids
           FROM documents d WHERE d.user_id = $1 AND d.id = $2::uuid`,
        [tenantId, documentId]
      );
      return result.rows.at(0) ?? null;
    });
  }

  async values(tenantId: string, documentIds: readonly string[]): Promise<StoredValueRow[]> {
    if (documentIds.length === 0) return [];
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<StoredValueRow>(VALUES, [[...documentIds]]);
      return result.rows;
    });
  }

  /** Changes whenever a document, a label assignment or a value changes. */
  async fingerprint(tenantId: string): Promise<string> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<{ fp: string }>(
        `SELECT concat_ws('/', count(DISTINCT d.id), max(d.updated_at),
                  count(DISTINCT d.id) FILTER (WHERE d.status = 'ready'),
                  (SELECT concat_ws('-', count(*), count(*) FILTER (WHERE v.user_confirmed),
                          sum(hashtext(COALESCE(v.value_text, ''))::bigint))
                     FROM document_field_values v JOIN documents x ON x.id = v.document_id
                    WHERE x.user_id = $1),
                  (SELECT sum(hashtext(dt.tag_id::text || dt.document_id::text)::bigint)
                     FROM document_tags dt JOIN documents x ON x.id = dt.document_id
                    WHERE x.user_id = $1)) AS fp
           FROM documents d WHERE d.user_id = $1`,
        [tenantId]
      );
      return result.rows.at(0)?.fp ?? '';
    });
  }
}
