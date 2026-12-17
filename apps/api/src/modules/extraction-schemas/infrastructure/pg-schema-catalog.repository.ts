// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ExtractionSchemaIcon,
  SchemaCatalogField,
  SchemaSubmissionDto,
  SchemaSubmissionStatus,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { normalizeSchemaIcon } from '../domain/extraction-schema.js';

const STATUSES: readonly SchemaSubmissionStatus[] = ['pending', 'published', 'rejected', 'merged'];
const FIELD_TYPES = ['text', 'date', 'decimal', 'currency'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFields(value: unknown): SchemaCatalogField[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((f) => ({
    key: parseString(f.key),
    label: parseString(f.label),
    type: FIELD_TYPES.find((t) => t === f.type) ?? 'text',
    required: f.required === true,
    description: typeof f.description === 'string' ? f.description : '',
    examples: Array.isArray(f.examples)
      ? f.examples.filter((x): x is string => typeof x === 'string')
      : [],
  }));
}

export interface CatalogEntryRow extends SchemaSubmissionDto {
  version: number;
  license: string;
  submittedBy: string | null;
}

function iso(value: unknown): string | null {
  return value instanceof Date ? value.toISOString() : typeof value === 'string' ? value : null;
}

function mapRow(row: Record<string, unknown>): CatalogEntryRow {
  return {
    id: parseString(row.id),
    name: parseString(row.name),
    description: parseString(row.description),
    icon: normalizeSchemaIcon(typeof row.icon === 'string' ? row.icon : undefined),
    category: parseString(row.category),
    tags: Array.isArray(row.tags) ? row.tags.filter((t): t is string => typeof t === 'string') : [],
    fields: parseFields(row.fields),
    authorName: parseString(row.author_name),
    note: parseString(row.note),
    status: STATUSES.find((s) => s === row.status) ?? 'pending',
    replacesEntryId: typeof row.replaces_entry_id === 'string' ? row.replaces_entry_id : null,
    reviewNote: parseString(row.review_note),
    createdAt: iso(row.created_at) ?? '',
    reviewedAt: iso(row.reviewed_at),
    version: parseNumber(row.version, 1),
    license: parseString(row.license) || 'CC-BY-4.0',
    submittedBy: typeof row.submitted_by === 'string' ? row.submitted_by : null,
  };
}

interface NewSubmission {
  id: string;
  name: string;
  description: string;
  icon: ExtractionSchemaIcon;
  category: string;
  tags: string[];
  fields: SchemaCatalogField[];
  authorName: string;
  note: string;
  replacesEntryId: string | null;
  submittedBy: string;
  submittedTenant: string;
}

/** Instance-wide marketplace tables. They hold no tenant content beyond what a user chose to submit. */
@Injectable()
export class PgSchemaCatalogRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async published(): Promise<CatalogEntryRow[]> {
    const r = await this.pool.query<Record<string, unknown>>(
      `SELECT * FROM schema_catalog_entries WHERE status = 'published' ORDER BY lower(name)`
    );
    return r.rows.map(mapRow);
  }

  async find(id: string): Promise<CatalogEntryRow | null> {
    const r = await this.pool.query<Record<string, unknown>>(
      `SELECT * FROM schema_catalog_entries WHERE id = $1`,
      [id]
    );
    const row = r.rows.at(0);
    return row ? mapRow(row) : null;
  }

  async bySubmitter(userId: string): Promise<CatalogEntryRow[]> {
    const r = await this.pool.query<Record<string, unknown>>(
      `SELECT * FROM schema_catalog_entries WHERE submitted_by = $1 ORDER BY created_at DESC LIMIT 100`,
      [userId]
    );
    return r.rows.map(mapRow);
  }

  async byStatus(status: SchemaSubmissionStatus): Promise<CatalogEntryRow[]> {
    const r = await this.pool.query<Record<string, unknown>>(
      `SELECT * FROM schema_catalog_entries WHERE status = $1 ORDER BY created_at DESC LIMIT 200`,
      [status]
    );
    return r.rows.map(mapRow);
  }

  async countPendingBy(userId: string): Promise<number> {
    const r = await this.pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM schema_catalog_entries WHERE submitted_by = $1 AND status = 'pending'`,
      [userId]
    );
    return parseNumber(r.rows.at(0)?.n, 0);
  }

  async insert(s: NewSubmission): Promise<void> {
    await this.pool.query(
      `INSERT INTO schema_catalog_entries
         (id, name, description, icon, category, tags, fields, author_name, note, status,
          replaces_entry_id, submitted_by, submitted_tenant)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, 'pending', $10, $11, $12)`,
      [
        s.id,
        s.name,
        s.description,
        s.icon,
        s.category,
        s.tags,
        JSON.stringify(s.fields),
        s.authorName,
        s.note,
        s.replacesEntryId,
        s.submittedBy,
        s.submittedTenant,
      ]
    );
  }

  /** Publishes a submission; an update of a published entry raises that entry's version instead. */
  async publish(id: string, reviewer: string, note: string): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const sub = await client.query<Record<string, unknown>>(
        `SELECT * FROM schema_catalog_entries WHERE id = $1 AND status = 'pending' FOR UPDATE`,
        [id]
      );
      const row = sub.rows.at(0);
      if (!row) throw new Error('not pending');
      const target = typeof row.replaces_entry_id === 'string' ? row.replaces_entry_id : null;
      if (target) {
        await client.query(
          `UPDATE schema_catalog_entries
              SET name = $2, description = $3, icon = $4, category = $5, tags = $6, fields = $7::jsonb,
                  version = version + 1, updated_at = now(), reviewed_by = $8, reviewed_at = now()
            WHERE id = $1 AND status = 'published'`,
          [
            target,
            row.name,
            row.description,
            row.icon,
            row.category,
            row.tags,
            JSON.stringify(row.fields),
            reviewer,
          ]
        );
        await client.query(
          `UPDATE schema_catalog_entries SET status = 'merged', review_note = $2, reviewed_by = $3, reviewed_at = now(), updated_at = now() WHERE id = $1`,
          [id, note, reviewer]
        );
      } else {
        await client.query(
          `UPDATE schema_catalog_entries SET status = 'published', review_note = $2, reviewed_by = $3, reviewed_at = now(), updated_at = now() WHERE id = $1`,
          [id, note, reviewer]
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async reject(id: string, reviewer: string, note: string): Promise<boolean> {
    const r = await this.pool.query(
      `UPDATE schema_catalog_entries SET status = 'rejected', review_note = $2, reviewed_by = $3, reviewed_at = now(), updated_at = now()
        WHERE id = $1 AND status = 'pending'`,
      [id, note, reviewer]
    );
    return (r.rowCount ?? 0) > 0;
  }

  /** Workspaces per catalog entry that adopted it (counts only). */
  async adoptions(): Promise<Map<string, number>> {
    const r = await this.pool.query<{ catalog_id: string; n: number }>(
      `SELECT catalog_id, count(DISTINCT tenant_id)::int AS n FROM schema_catalog_adoptions GROUP BY catalog_id`
    );
    return new Map(r.rows.map((x) => [x.catalog_id, parseNumber(x.n, 0)]));
  }
}
