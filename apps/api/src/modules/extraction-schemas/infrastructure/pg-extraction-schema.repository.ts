// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  EXTRACTION_SCHEMA_FIELD_TYPES,
  type ExtractionSchemaDefinition,
  type ExtractionSchemaFieldDefinition,
  type ExtractionSchemaIcon,
  SCHEMA_FIELD_ROLES,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { ValidationError } from '../../../shared/domain/errors.js';
import { parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import {
  EMPTY_DEFINITION,
  type ExtractionSchemaRecord,
  type ExtractionSchemaVersionRecord,
  normalizeSchemaIcon,
} from '../domain/extraction-schema.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function parseField(value: unknown): ExtractionSchemaFieldDefinition | null {
  if (!isRecord(value)) return null;
  const fieldType = EXTRACTION_SCHEMA_FIELD_TYPES.find((type) => type === value.fieldType);
  if (typeof value.key !== 'string' || typeof value.label !== 'string' || !fieldType) return null;
  return {
    key: value.key,
    label: value.label,
    fieldType,
    required: value.required === true,
    description: typeof value.description === 'string' ? value.description : '',
    positiveExamples: stringList(value.positiveExamples),
    negativeExamples: stringList(value.negativeExamples),
    showInFilter: value.showInFilter === true,
    role: SCHEMA_FIELD_ROLES.find((r) => r === value.role) ?? null,
  };
}

function parseDefinition(value: unknown): ExtractionSchemaDefinition {
  if (!isRecord(value)) return EMPTY_DEFINITION;
  const fields = Array.isArray(value.fields)
    ? value.fields.map(parseField).filter((f): f is ExtractionSchemaFieldDefinition => f !== null)
    : [];
  return { fields, labelIds: stringList(value.labelIds) };
}

function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : parseString(value);
}

function isUniqueViolation(error: unknown): boolean {
  return isRecord(error) && error.code === '23505';
}

const SELECT_SCHEMAS = `
  SELECT s.id, s.tenant_id, s.name, s.description, s.icon, s.draft, s.active_version,
         s.catalog_id, s.catalog_version, s.created_at, s.updated_at,
         COALESCE(v.versions, '[]'::json) AS versions
    FROM extraction_schemas s
    LEFT JOIN LATERAL (
      SELECT json_agg(json_build_object(
               'version', x.version, 'note', x.note,
               'createdAt', x.created_at, 'definition', x.definition)
             ORDER BY x.version DESC) AS versions
        FROM extraction_schema_versions x
       WHERE x.schema_id = s.id
    ) v ON true
   WHERE s.tenant_id = $1`;

function mapVersions(value: unknown): ExtractionSchemaVersionRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((row) => ({
    version: parseNumber(row.version, 1),
    note: typeof row.note === 'string' ? row.note : '',
    createdAt: iso(row.createdAt),
    definition: parseDefinition(row.definition),
  }));
}

function mapRow(row: Record<string, unknown>): ExtractionSchemaRecord {
  return {
    id: parseString(row.id),
    tenantId: parseString(row.tenant_id),
    name: parseString(row.name),
    description: typeof row.description === 'string' ? row.description : '',
    icon: normalizeSchemaIcon(typeof row.icon === 'string' ? row.icon : undefined),
    draft: parseDefinition(row.draft),
    activeVersion: row.active_version === null ? null : parseNumber(row.active_version, 1),
    versions: mapVersions(row.versions),
    catalog:
      typeof row.catalog_id === 'string'
        ? { id: row.catalog_id, version: parseNumber(row.catalog_version, 1) }
        : null,
    documentCount: 0,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

/** Documents the schema applies to: those with one of its labels, or all when it has none. */
async function countDocuments(
  client: pg.PoolClient,
  tenantId: string,
  record: ExtractionSchemaRecord
): Promise<number> {
  const active = record.versions.find((v) => v.version === record.activeVersion)?.definition;
  // A draft without fields reads nothing yet, so it applies to no document.
  if (!active && record.draft.fields.length === 0) return 0;
  const labelIds = (active ?? record.draft).labelIds;
  const result =
    labelIds.length === 0
      ? await client.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM documents WHERE user_id = $1`,
          [tenantId]
        )
      : await client.query<{ n: number }>(
          `SELECT count(DISTINCT d.id)::int AS n
             FROM documents d JOIN document_tags dt ON dt.document_id = d.id
            WHERE d.user_id = $1 AND dt.tag_id::text = ANY($2::text[])`,
          [tenantId, labelIds]
        );
  return parseNumber(result.rows.at(0)?.n, 0);
}

interface SchemaWrite {
  name?: string;
  description?: string;
  icon?: ExtractionSchemaIcon;
  draft?: ExtractionSchemaDefinition;
  /** Marketplace version the draft was last brought up to. */
  catalogVersion?: number;
}

@Injectable()
export class PgExtractionSchemaRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async list(tenantId: string): Promise<ExtractionSchemaRecord[]> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `${SELECT_SCHEMAS} ORDER BY lower(s.name)`,
        [tenantId]
      );
      const records = result.rows.map(mapRow);
      for (const record of records) {
        record.documentCount = await countDocuments(client, tenantId, record);
      }
      return records;
    });
  }

  async find(tenantId: string, id: string): Promise<ExtractionSchemaRecord | null> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `${SELECT_SCHEMAS} AND s.id::text = $2`,
        [tenantId, id]
      );
      const row = result.rows.at(0);
      if (row === undefined) return null;
      const record = mapRow(row);
      record.documentCount = await countDocuments(client, tenantId, record);
      return record;
    });
  }

  async create(
    tenantId: string,
    input: Required<Omit<SchemaWrite, 'draft' | 'catalogVersion'>> & {
      draft: ExtractionSchemaDefinition;
      catalog?: { id: string; version: number } | null;
    }
  ): Promise<string> {
    try {
      return await withTenantPgClient(this.pool, tenantId, async (client) => {
        const result = await client.query<{ id: string }>(
          `INSERT INTO extraction_schemas (tenant_id, name, description, icon, draft, catalog_id, catalog_version)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7) RETURNING id`,
          [
            tenantId,
            input.name,
            input.description,
            input.icon,
            JSON.stringify(input.draft),
            input.catalog?.id ?? null,
            input.catalog?.version ?? null,
          ]
        );
        const id = parseString(result.rows[0]?.id);
        if (input.catalog) {
          // Anonymous count for the marketplace: ids only.
          await client.query(
            `INSERT INTO schema_catalog_adoptions (schema_id, catalog_id, tenant_id) VALUES ($1::uuid, $2, $3)
             ON CONFLICT (schema_id) DO NOTHING`,
            [id, input.catalog.id, tenantId]
          );
        }
        return id;
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ValidationError('Ein Schema mit diesem Namen gibt es schon');
      throw error;
    }
  }

  async update(tenantId: string, id: string, input: SchemaWrite): Promise<void> {
    try {
      await withTenantPgClient(this.pool, tenantId, async (client) => {
        await client.query(
          `UPDATE extraction_schemas
              SET name = COALESCE($3, name),
                  description = COALESCE($4, description),
                  icon = COALESCE($5, icon),
                  draft = COALESCE($6::jsonb, draft),
                  catalog_version = CASE WHEN catalog_id IS NULL THEN catalog_version ELSE COALESCE($7, catalog_version) END,
                  updated_at = now()
            WHERE tenant_id = $1 AND id::text = $2`,
          [
            tenantId,
            id,
            input.name ?? null,
            input.description ?? null,
            input.icon ?? null,
            input.draft ? JSON.stringify(input.draft) : null,
            input.catalogVersion ?? null,
          ]
        );
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ValidationError('Ein Schema mit diesem Namen gibt es schon');
      throw error;
    }
  }

  /** Stores the draft as the next version and makes it active, atomically. */
  async publish(
    tenantId: string,
    id: string,
    definition: ExtractionSchemaDefinition,
    note: string
  ): Promise<number> {
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const next = await client.query<{ version: number }>(
        `SELECT COALESCE(max(version), 0) + 1 AS version
           FROM extraction_schema_versions WHERE schema_id::text = $1`,
        [id]
      );
      const version = parseNumber(next.rows[0]?.version, 1);
      await client.query(
        `INSERT INTO extraction_schema_versions (schema_id, tenant_id, version, note, definition)
         VALUES ($1::uuid, $2, $3, $4, $5::jsonb)`,
        [id, tenantId, version, note, JSON.stringify(definition)]
      );
      await client.query(
        `UPDATE extraction_schemas SET active_version = $3, updated_at = now()
          WHERE tenant_id = $1 AND id::text = $2`,
        [tenantId, id, version]
      );
      return version;
    });
  }

  async setActiveVersion(tenantId: string, id: string, version: number | null): Promise<void> {
    await withTenantPgClient(this.pool, tenantId, async (client) => {
      await client.query(
        `UPDATE extraction_schemas SET active_version = $3, updated_at = now()
          WHERE tenant_id = $1 AND id::text = $2`,
        [tenantId, id, version]
      );
    });
  }

  async delete(tenantId: string, id: string): Promise<void> {
    await withTenantPgClient(this.pool, tenantId, async (client) => {
      await client.query(`DELETE FROM extraction_schemas WHERE tenant_id = $1 AND id::text = $2`, [
        tenantId,
        id,
      ]);
    });
  }
}
