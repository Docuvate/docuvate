// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { canonicalFieldName } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import type { FieldModelCase } from '../../../shared/domain/ports.js';
import { isRecord, parseString } from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { globalFieldStorageKey } from '../domain/recognized-field.entity.js';

/** Ready documents with layout blocks and at least one value a person confirmed. */
@Injectable()
export class PgFieldModelCaseReader {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async cases(userId: string): Promise<FieldModelCase[]> {
    return withTenantPgClient(this.pool, userId, async (client) => {
      const schemas = await client.query<{ id: string; name: string; definition: unknown }>(
        `SELECT s.id, s.name, v.definition
           FROM extraction_schemas s
           JOIN extraction_schema_versions v
             ON v.schema_id = s.id AND v.version = s.active_version
          WHERE s.tenant_id = $1
          ORDER BY s.name, s.id`,
        [userId]
      );
      const owners = new Map<
        string,
        { schemaId: string; schemaName: string; key: string; label: string; fieldType: string }
      >();
      for (const schema of schemas.rows) {
        const fields = isRecord(schema.definition) ? schema.definition.fields : null;
        for (const field of Array.isArray(fields) ? fields.filter(isRecord) : []) {
          const key = parseString(field.key);
          owners.set(globalFieldStorageKey(key), {
            schemaId: schema.id,
            schemaName: schema.name,
            key,
            label: parseString(field.label) || key,
            fieldType: parseString(field.fieldType) || 'text',
          });
        }
      }
      if (owners.size === 0) return [];
      const values = await client.query<{
        document_id: string;
        field_storage_key: string;
        absent: boolean;
      }>(
        `SELECT v.document_id, v.field_storage_key, btrim(v.value_text) = '' AS absent
           FROM document_field_values v
           JOIN documents d ON d.id = v.document_id
          WHERE d.user_id = $1 AND d.status = 'ready' AND v.user_confirmed
            AND v.field_storage_key = ANY($2::text[])
            AND EXISTS (SELECT 1 FROM document_extraction_blocks b WHERE b.document_id = d.id)
          ORDER BY d.updated_at DESC, d.id, v.field_storage_key`,
        [userId, [...owners.keys()]]
      );
      const corrections = await client.query<{ document_id: string; name: string }>(
        `SELECT DISTINCT c.document_id, n.name
           FROM extraction_field_corrections c
           JOIN extraction_field_names n ON n.id = c.field_name_id
          WHERE c.user_id = $1`,
        [userId]
      );
      const corrected = new Set(corrections.rows.map((r) => `${r.document_id} ${r.name}`));
      const cases = new Map<string, FieldModelCase>();
      for (const row of values.rows) {
        const owner = owners.get(row.field_storage_key);
        if (!owner) continue;
        const id = `${row.document_id} ${owner.schemaId}`;
        const entry: FieldModelCase = cases.get(id) ?? {
          documentId: row.document_id,
          schemaId: owner.schemaId,
          schemaName: owner.schemaName,
          fields: [],
        };
        entry.fields.push({
          key: owner.key,
          label: owner.label,
          fieldType: owner.fieldType,
          expected: row.absent ? 'absent' : 'value',
          corrected: corrected.has(`${row.document_id} ${canonicalFieldName(owner.key)}`),
        });
        cases.set(id, entry);
      }
      return [...cases.values()];
    });
  }

  /** Fields the active version of a schema owns. */
  async schemaFieldKeys(userId: string, schemaId: string): Promise<Set<string>> {
    return withTenantPgClient(this.pool, userId, async (client) => {
      const result = await client.query<{ key: string }>(
        `SELECT f ->> 'key' AS key
           FROM extraction_schemas s
           JOIN extraction_schema_versions v
             ON v.schema_id = s.id AND v.version = s.active_version
          CROSS JOIN LATERAL jsonb_array_elements(v.definition -> 'fields') f
          WHERE s.tenant_id = $1 AND s.id = $2`,
        [userId, schemaId]
      );
      return new Set(result.rows.map((r) => r.key));
    });
  }
}
