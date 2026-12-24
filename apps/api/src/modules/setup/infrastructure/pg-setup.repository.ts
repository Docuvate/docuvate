// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

/** Newest documents looked at for an offer. */
const OFFER_DOCUMENTS = 30;

@Injectable()
export class PgSetupRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  /** Those of the given documents that belong to the tenant and have been read. */
  async ownReady(tenantId: string, documentIds: string[]): Promise<string[]> {
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT id FROM documents WHERE user_id = $1 AND id = ANY($2::uuid[]) AND status = 'ready'`,
      [tenantId, documentIds]
    );
    return rows.map((row) => row.id);
  }

  async newestWithoutLabel(tenantId: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT d.id FROM documents d
        WHERE d.user_id = $1 AND d.status = 'ready'
          AND EXISTS (SELECT 1 FROM document_representation r WHERE r.document_id = d.id)
          AND NOT EXISTS (SELECT 1 FROM document_tags dt JOIN tags t ON t.id = dt.tag_id
                           WHERE dt.document_id = d.id AND NOT t.is_inbox)
        ORDER BY d.created_at DESC
        LIMIT $2`,
      [tenantId, OFFER_DOCUMENTS]
    );
    return rows.map((row) => row.id);
  }

  /** Marketplace ids of the schemas the tenant has. */
  async adoptedSchemas(tenantId: string): Promise<Set<string>> {
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT catalog_id AS id FROM extraction_schemas
        WHERE tenant_id = $1 AND catalog_id IS NOT NULL`,
      [tenantId]
    );
    return new Set(rows.map((row) => row.id));
  }
}
