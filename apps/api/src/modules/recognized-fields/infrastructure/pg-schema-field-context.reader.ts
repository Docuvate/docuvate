// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import type { ConfirmedFieldValue, SchemaFieldMeaning } from '../../../shared/domain/ports.js';
import { isRecord, parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import {
  globalFieldStorageKey,
  parseGlobalFieldStorageKey,
} from '../domain/recognized-field.entity.js';

/** Confirmed values used as examples per field; enough to learn a layout, cheap to send. */
const CONFIRMED_PER_FIELD = 3;

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * What the schema-field extractor needs besides the document: each field's meaning and
 * examples from the active schema version, and values a person confirmed in other documents.
 */
@Injectable()
export class PgSchemaFieldContextReader {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async meanings(
    tenantId: string,
    keys: readonly string[]
  ): Promise<Map<string, SchemaFieldMeaning>> {
    const wanted = new Set(keys);
    const out = new Map<string, SchemaFieldMeaning>();
    if (wanted.size === 0) return out;
    const rows = await withTenantPgClient(this.pool, tenantId, async (client) => {
      const result = await client.query<{ definition: unknown }>(
        `SELECT v.definition
           FROM extraction_schemas s
           JOIN extraction_schema_versions v
             ON v.schema_id = s.id AND v.version = s.active_version
          WHERE s.tenant_id = $1`,
        [tenantId]
      );
      return result.rows;
    });
    for (const row of rows) {
      const definition = row.definition;
      if (!isRecord(definition) || !Array.isArray(definition.fields)) continue;
      for (const field of definition.fields) {
        if (!isRecord(field)) continue;
        const key = parseString(field.key);
        if (!wanted.has(key)) continue;
        out.set(key, {
          description: typeof field.description === 'string' ? field.description : '',
          positiveExamples: stringList(field.positiveExamples),
          negativeExamples: stringList(field.negativeExamples),
        });
      }
    }
    return out;
  }

  async confirmedValues(
    tenantId: string,
    keys: readonly string[],
    excludeDocumentId: string
  ): Promise<ConfirmedFieldValue[]> {
    if (keys.length === 0) return [];
    const storageKeys = keys.map(globalFieldStorageKey);
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const values = await client.query<{
        document_id: string;
        field_storage_key: string;
        value_text: string;
      }>(
        `SELECT document_id, field_storage_key, value_text
           FROM (
             SELECT v.document_id, v.field_storage_key, v.value_text,
                    row_number() OVER (PARTITION BY v.field_storage_key
                                       ORDER BY d.updated_at DESC, d.id) AS rn
               FROM document_field_values v
               JOIN documents d ON d.id = v.document_id
              WHERE d.user_id = $1
                AND d.id <> $3::uuid
                AND v.user_confirmed
                AND btrim(v.value_text) <> ''
                AND v.field_storage_key = ANY($2::text[])
           ) ranked
          WHERE rn <= $4`,
        [tenantId, storageKeys, excludeDocumentId, CONFIRMED_PER_FIELD]
      );
      if (values.rows.length === 0) return [];
      const documentIds = [...new Set(values.rows.map((r) => r.document_id))];
      const blocks = await client.query<{
        document_id: string;
        page: number;
        x: number;
        y: number;
        width: number;
        height: number;
        text: string;
      }>(
        `SELECT document_id, page, x, y, width, height, text
           FROM document_extraction_blocks
          WHERE document_id = ANY($1::uuid[])
          ORDER BY document_id, position`,
        [documentIds]
      );
      const byDoc = new Map<string, ExtractionBlock[]>();
      for (const row of blocks.rows) {
        const list = byDoc.get(row.document_id) ?? [];
        list.push({
          page: parseNumber(row.page),
          x: parseNumber(row.x),
          y: parseNumber(row.y),
          width: parseNumber(row.width),
          height: parseNumber(row.height),
          text: parseString(row.text),
        });
        byDoc.set(row.document_id, list);
      }
      return values.rows.flatMap((row) => {
        const docBlocks = byDoc.get(row.document_id);
        if (!docBlocks || docBlocks.length === 0) return [];
        return [
          {
            fieldKey: parseGlobalFieldStorageKey(row.field_storage_key) ?? row.field_storage_key,
            value: row.value_text,
            blocks: docBlocks,
          },
        ];
      });
    });
  }
}
