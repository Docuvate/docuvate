// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DataRevisionDto, DataViewCellDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { globalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';

interface CurrentDocumentValues {
  documentId: string;
  title: string;
  values: Record<string, DataViewCellDto>;
}

interface ValueRow {
  document_id: string;
  title?: string;
  field_key: string | null;
  value_text: string | null;
  value_numeric: string | number | null;
  value_date: string | null;
  confidence: number | null;
  confirmed: boolean | null;
}

function toCell(row: ValueRow): DataViewCellDto {
  const numeric =
    row.value_numeric === null || row.value_numeric === '' ? null : Number(row.value_numeric);
  return {
    text: row.value_text ?? '',
    numeric: numeric !== null && Number.isFinite(numeric) ? numeric : null,
    date: row.value_date,
    confidence: row.confidence,
    confirmed: row.confirmed === true,
  };
}

function storageKeyToField(storageKey: string, keys: readonly string[]): string | null {
  return keys.find((key) => globalFieldStorageKey(key) === storageKey) ?? null;
}

@Injectable()
export class PgDataViewRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  /** Newest documents the schema applies to, with their current values for `keys`. */
  async currentValues(
    tenantId: string,
    labelIds: readonly string[],
    keys: readonly string[],
    limit: number,
    documentIds?: readonly string[]
  ): Promise<{ rows: CurrentDocumentValues[]; truncated: boolean }> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const docs = await client.query<{ id: string; title: string }>(
        `SELECT d.id, COALESCE(NULLIF(btrim(d.title), ''), d.filename) AS title
           FROM documents d
          WHERE d.user_id = $1
            AND (cardinality($2::text[]) = 0
                 OR EXISTS (SELECT 1 FROM document_tags dt
                             WHERE dt.document_id = d.id AND dt.tag_id::text = ANY($2::text[])))
            AND ($4::text[] IS NULL OR d.id::text = ANY($4::text[]))
          ORDER BY d.created_at DESC, d.id
          LIMIT $3`,
        [tenantId, [...labelIds], limit + 1, documentIds ? [...documentIds] : null]
      );
      const truncated = docs.rows.length > limit;
      const page = docs.rows.slice(0, limit);
      if (page.length === 0 || keys.length === 0) {
        return {
          rows: page.map((d) => ({ documentId: d.id, title: d.title, values: {} })),
          truncated,
        };
      }
      const values = await client.query<ValueRow>(
        `SELECT v.document_id, v.field_storage_key AS field_key, v.value_text,
                v.value_numeric, to_char(v.value_date, 'YYYY-MM-DD') AS value_date,
                v.confidence, v.user_confirmed AS confirmed
           FROM document_field_values v
          WHERE v.document_id::text = ANY($1::text[])
            AND v.field_storage_key = ANY($2::text[])`,
        [page.map((d) => d.id), keys.map(globalFieldStorageKey)]
      );
      const byDoc = new Map<string, Record<string, DataViewCellDto>>();
      for (const row of values.rows) {
        const key = row.field_key ? storageKeyToField(row.field_key, keys) : null;
        if (!key || !(row.value_text ?? '').trim()) continue;
        const cells = byDoc.get(row.document_id) ?? {};
        cells[key] = toCell(row);
        byDoc.set(row.document_id, cells);
      }
      return {
        rows: page.map((d) => ({
          documentId: d.id,
          title: d.title,
          values: byDoc.get(d.id) ?? {},
        })),
        truncated,
      };
    });
  }

  /** Human decisions per field over the given documents (distinct documents per kind). */
  async fieldDecisions(
    tenantId: string,
    documentIds: readonly string[],
    keys: readonly string[]
  ): Promise<Map<string, { confirmed: number; corrected: number; added: number }>> {
    const out = new Map<string, { confirmed: number; corrected: number; added: number }>();
    if (documentIds.length === 0 || keys.length === 0) return out;
    const storage = keys.flatMap((k) => [k, globalFieldStorageKey(k)]);
    const fieldOf = (raw: string) =>
      keys.find((k) => k === raw || globalFieldStorageKey(k) === raw);
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const confirmed = await client.query<{ field_key: string; n: string }>(
        `SELECT field_key, count(DISTINCT document_id) AS n FROM extraction_field_confirmations
          WHERE user_id = $1 AND document_id::text = ANY($2::text[]) AND field_key = ANY($3::text[])
          GROUP BY field_key`,
        [tenantId, [...documentIds], storage]
      );
      const corrections = await client.query<{ field_key: string; added: boolean; n: string }>(
        `SELECT field_key, btrim(old_value) = '' AS added, count(DISTINCT document_id) AS n
           FROM extraction_field_corrections
          WHERE user_id = $1 AND document_id::text = ANY($2::text[]) AND field_key = ANY($3::text[])
          GROUP BY field_key, btrim(old_value) = ''`,
        [tenantId, [...documentIds], storage]
      );
      const at = (raw: string) => {
        const key = fieldOf(raw);
        if (!key) return null;
        const entry = out.get(key) ?? { confirmed: 0, corrected: 0, added: 0 };
        out.set(key, entry);
        return entry;
      };
      for (const row of confirmed.rows) {
        const e = at(row.field_key);
        if (e) e.confirmed += Number(row.n);
      }
      for (const row of corrections.rows) {
        const e = at(row.field_key);
        if (!e) continue;
        if (row.added) e.added += Number(row.n);
        else e.corrected += Number(row.n);
      }
      return out;
    });
  }

  /** All revisions of one document for one schema, newest first. */
  async revisions(
    tenantId: string,
    schemaId: string,
    documentIds: readonly string[],
    latestOnly: boolean
  ): Promise<Map<string, DataRevisionDto[]>> {
    const result = new Map<string, DataRevisionDto[]>();
    if (documentIds.length === 0) return result;
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const revisions = await client.query<{
        id: string;
        document_id: string;
        revision: number;
        schema_version: number;
        published_at: Date;
      }>(
        `SELECT ${latestOnly ? 'DISTINCT ON (r.document_id)' : ''}
                r.id, r.document_id, r.revision, r.schema_version, r.published_at
           FROM document_data_revisions r
          WHERE r.tenant_id = $1 AND r.schema_id::text = $2
            AND r.document_id::text = ANY($3::text[])
          ORDER BY r.document_id, r.revision DESC`,
        [tenantId, schemaId, [...documentIds]]
      );
      if (revisions.rows.length === 0) return result;
      const values = await client.query<ValueRow & { revision_id: string }>(
        `SELECT revision_id, revision_id AS document_id, field_key, value_text, value_numeric,
                to_char(value_date, 'YYYY-MM-DD') AS value_date, confidence, confirmed
           FROM document_data_revision_values
          WHERE revision_id::text = ANY($1::text[])`,
        [revisions.rows.map((r) => r.id)]
      );
      const cellsByRevision = new Map<string, Record<string, DataViewCellDto>>();
      for (const row of values.rows) {
        const cells = cellsByRevision.get(row.revision_id) ?? {};
        if (row.field_key) cells[row.field_key] = toCell(row);
        cellsByRevision.set(row.revision_id, cells);
      }
      for (const r of revisions.rows) {
        const list = result.get(r.document_id) ?? [];
        list.push({
          revision: parseNumber(r.revision, 1),
          schemaVersion: parseNumber(r.schema_version, 1),
          publishedAt: r.published_at.toISOString(),
          values: cellsByRevision.get(r.id) ?? {},
        });
        result.set(r.document_id, list);
      }
      return result;
    });
  }

  /** Documents with at least one published revision for the schema, newest publication first. */
  async publishedDocumentIds(tenantId: string, schemaId: string, limit: number): Promise<string[]> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const rows = await client.query<{ document_id: string }>(
        `SELECT r.document_id
           FROM document_data_revisions r
          WHERE r.tenant_id = $1 AND r.schema_id::text = $2
          GROUP BY r.document_id
          ORDER BY max(r.published_at) DESC
          LIMIT $3`,
        [tenantId, schemaId, limit + 1]
      );
      return rows.rows.map((r) => parseString(r.document_id));
    });
  }

  /** Writes a new immutable revision and returns its number. */
  async insertRevision(
    tenantId: string,
    documentId: string,
    schemaId: string,
    schemaVersion: number,
    values: Record<string, DataViewCellDto>
  ): Promise<number> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      // Serialize publishes of the same document and schema.
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `${documentId}:${schemaId}`,
      ]);
      const next = await client.query<{ revision: number }>(
        `SELECT COALESCE(max(revision), 0) + 1 AS revision
           FROM document_data_revisions
          WHERE document_id::text = $1 AND schema_id::text = $2`,
        [documentId, schemaId]
      );
      const revision = parseNumber(next.rows.at(0)?.revision, 1);
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO document_data_revisions
           (tenant_id, document_id, schema_id, schema_version, revision)
         VALUES ($1, $2::uuid, $3::uuid, $4, $5) RETURNING id`,
        [tenantId, documentId, schemaId, schemaVersion, revision]
      );
      const revisionId = parseString(inserted.rows.at(0)?.id);
      for (const [key, cell] of Object.entries(values)) {
        await client.query(
          `INSERT INTO document_data_revision_values
             (revision_id, tenant_id, field_key, value_text, value_numeric, value_date,
              confidence, confirmed)
           VALUES ($1::uuid, $2, $3, $4, $5, $6::date, $7, $8)`,
          [
            revisionId,
            tenantId,
            key,
            cell.text,
            cell.numeric,
            cell.date,
            cell.confidence,
            cell.confirmed,
          ]
        );
      }
      return revision;
    });
  }
}
