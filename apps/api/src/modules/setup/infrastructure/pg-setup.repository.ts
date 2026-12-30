// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

/** Newest documents looked at for an offer. */
const OFFER_DOCUMENTS = 100;

/** Row-level security hides schemas and representations from a query without the tenant. */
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

  /** `inInbox` is false once a person has filed the document without a label. */
  async newestWithoutLabel(tenantId: string): Promise<{ id: string; inInbox: boolean }[]> {
    const { rows } = await withTenantPgClient(this.pool, tenantId, (client) =>
      client.query<{ id: string; inInbox: boolean }>(
        `SELECT d.id,
                EXISTS (SELECT 1 FROM document_tags dt WHERE dt.document_id = d.id) AS "inInbox"
           FROM documents d
          WHERE d.user_id = $1 AND d.status = 'ready'
            AND EXISTS (SELECT 1 FROM document_representation r WHERE r.document_id = d.id)
            AND NOT EXISTS (SELECT 1 FROM document_tags dt JOIN tags t ON t.id = dt.tag_id
                             WHERE dt.document_id = d.id AND NOT t.is_inbox)
          ORDER BY d.created_at DESC
          LIMIT $2`,
        [tenantId, OFFER_DOCUMENTS]
      )
    );
    return rows;
  }

  /** The tenant's schemas from the marketplace, oldest first, with the label the active version listens to. */
  async adoptedSchemas(tenantId: string): Promise<{ id: string; label: string | null }[]> {
    const { rows } = await withTenantPgClient(this.pool, tenantId, (client) =>
      client.query<{ id: string; label: string | null }>(
        `SELECT s.catalog_id AS id, t.name AS label
           FROM extraction_schemas s
           LEFT JOIN extraction_schema_versions v
                  ON v.schema_id = s.id AND v.version = s.active_version
           LEFT JOIN tags t
                  ON t.user_id = s.tenant_id AND t.id::text = v.definition->'labelIds'->>0
          WHERE s.tenant_id = $1 AND s.catalog_id IS NOT NULL
          ORDER BY s.created_at, s.id`,
        [tenantId]
      )
    );
    return rows;
  }
}
