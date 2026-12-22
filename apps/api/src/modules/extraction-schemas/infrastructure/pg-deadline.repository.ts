// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { globalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';

interface DatedValueRow {
  documentId: string;
  title: string;
  fieldKey: string;
  /** Null when the stored value has no date column yet; `text` then decides. */
  date: string | null;
  text: string;
  confirmed: boolean;
  confidence: number | null;
}

interface AmountValueRow {
  documentId: string;
  fieldKey: string;
  text: string;
  numeric: number | null;
  confirmed: boolean;
}

/** Current field values for the deadline view: dates in a range and the amounts next to them. */
@Injectable()
export class PgDeadlineRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async datedValues(
    tenantId: string,
    input: {
      labelIds: readonly string[];
      dateKeys: readonly string[];
      amountKeys: readonly string[];
      from: string;
      to: string;
      limit: number;
    }
  ): Promise<{ dates: DatedValueRow[]; amounts: AmountValueRow[] }> {
    if (input.dateKeys.length === 0) return { dates: [], amounts: [] };
    const keyOf = (keys: readonly string[], storage: string) =>
      keys.find((k) => globalFieldStorageKey(k) === storage) ?? null;
    return withTenantPgClient(this.pool, tenantId, async (client) => {
      const dates = await client.query<{
        document_id: string;
        title: string;
        field_key: string;
        value_date: string | null;
        value_text: string;
        confirmed: boolean | null;
        confidence: number | null;
      }>(
        `SELECT v.document_id, COALESCE(NULLIF(btrim(d.title), ''), d.filename) AS title,
                v.field_storage_key AS field_key, to_char(v.value_date, 'YYYY-MM-DD') AS value_date,
                v.value_text, v.user_confirmed AS confirmed, v.confidence
           FROM document_field_values v
           JOIN documents d ON d.id = v.document_id
          WHERE d.user_id = $1
            AND v.field_storage_key = ANY($2::text[])
            AND (v.value_date IS NULL OR v.value_date BETWEEN $3::date AND $4::date)
            AND btrim(COALESCE(v.value_text, '')) <> ''
            AND (cardinality($5::text[]) = 0
                 OR EXISTS (SELECT 1 FROM document_tags dt
                             WHERE dt.document_id = d.id AND dt.tag_id::text = ANY($5::text[])))
          ORDER BY v.value_date, d.id
          LIMIT $6`,
        [
          tenantId,
          input.dateKeys.map(globalFieldStorageKey),
          input.from,
          input.to,
          [...input.labelIds],
          input.limit,
        ]
      );
      const rows: DatedValueRow[] = [];
      for (const r of dates.rows) {
        const fieldKey = keyOf(input.dateKeys, r.field_key);
        if (!fieldKey) continue;
        rows.push({
          documentId: r.document_id,
          title: r.title,
          fieldKey,
          date: r.value_date,
          text: r.value_text,
          confirmed: r.confirmed === true,
          confidence: r.confidence,
        });
      }
      if (rows.length === 0 || input.amountKeys.length === 0) return { dates: rows, amounts: [] };
      const amounts = await client.query<{
        document_id: string;
        field_key: string;
        value_text: string | null;
        value_numeric: string | number | null;
        confirmed: boolean | null;
      }>(
        `SELECT v.document_id, v.field_storage_key AS field_key, v.value_text, v.value_numeric,
                v.user_confirmed AS confirmed
           FROM document_field_values v
          WHERE v.document_id::text = ANY($1::text[])
            AND v.field_storage_key = ANY($2::text[])`,
        [[...new Set(rows.map((r) => r.documentId))], input.amountKeys.map(globalFieldStorageKey)]
      );
      const amountRows: AmountValueRow[] = [];
      for (const r of amounts.rows) {
        const fieldKey = keyOf(input.amountKeys, r.field_key);
        if (!fieldKey) continue;
        const numeric =
          r.value_numeric === null || r.value_numeric === '' ? null : Number(r.value_numeric);
        amountRows.push({
          documentId: r.document_id,
          fieldKey,
          text: r.value_text ?? '',
          numeric: numeric !== null && Number.isFinite(numeric) ? numeric : null,
          confirmed: r.confirmed === true,
        });
      }
      return { dates: rows, amounts: amountRows };
    });
  }
}
