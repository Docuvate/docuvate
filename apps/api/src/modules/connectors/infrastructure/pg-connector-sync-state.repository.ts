// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

export interface ConnectorSyncState {
  lastRunAt: Date | null;
  lastErrorKey: string | null;
  cursor: string | null;
  processedRefs: string[];
}

interface SyncStateRow {
  installation_id: string;
  last_run_at: Date | null;
  last_error_key: string | null;
  cursor: string | null;
  processed_refs: string[] | null;
}

function toState(row: SyncStateRow): ConnectorSyncState {
  return {
    lastRunAt: row.last_run_at,
    lastErrorKey: row.last_error_key,
    cursor: row.cursor,
    processedRefs: row.processed_refs ?? [],
  };
}

/** Progress of the scheduled pull of an installation (SFTP and mail). */
@Injectable()
export class PgConnectorSyncStateRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async get(installationId: string): Promise<ConnectorSyncState | null> {
    const { rows } = await this.pool.query<SyncStateRow>(
      `SELECT installation_id, last_run_at, last_error_key, cursor, processed_refs
       FROM sftp_pull_sync_state WHERE installation_id = $1`,
      [installationId]
    );
    const row = rows.at(0);
    return row ? toState(row) : null;
  }

  async getMany(installationIds: string[]): Promise<Map<string, ConnectorSyncState>> {
    if (installationIds.length === 0) return new Map();
    const { rows } = await this.pool.query<SyncStateRow>(
      `SELECT installation_id, last_run_at, last_error_key, cursor, processed_refs
       FROM sftp_pull_sync_state WHERE installation_id = ANY($1::uuid[])`,
      [installationIds]
    );
    return new Map(rows.map((row) => [row.installation_id, toState(row)]));
  }

  /** Records a finished run: the new cursor, the refs that were handled, and no error. */
  async saveProgress(
    installationId: string,
    progress: { cursor: string | null; processedRefs: string[]; errorKey: string | null }
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO sftp_pull_sync_state (installation_id, last_run_at, last_error_key, cursor, processed_refs)
       VALUES ($1, now(), $2, $3, $4::text[])
       ON CONFLICT (installation_id) DO UPDATE SET
         last_run_at = now(), last_error_key = EXCLUDED.last_error_key,
         cursor = COALESCE(EXCLUDED.cursor, sftp_pull_sync_state.cursor),
         processed_refs = EXCLUDED.processed_refs`,
      [installationId, progress.errorKey, progress.cursor, progress.processedRefs.slice(-500)]
    );
  }

  async saveFailure(installationId: string, errorKey: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO sftp_pull_sync_state (installation_id, last_run_at, last_error_key)
       VALUES ($1, now(), $2)
       ON CONFLICT (installation_id) DO UPDATE SET last_run_at = now(), last_error_key = EXCLUDED.last_error_key`,
      [installationId, errorKey]
    );
  }
}
