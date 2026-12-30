// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AutomationDefinition,
  AutomationOrigin,
  AutomationRunDto,
  AutomationRunStatus,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { DOCUMENT_TITLE_SQL } from '../../../shared/infrastructure/database/document-title.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { parseAutomationDefinition } from '../domain/automation-definition.js';

export interface AutomationRecord {
  id: string;
  userId: string;
  createdBy: string;
  /** The person whose rights it has: whoever last changed what it does or switched it on. */
  runsAs: string;
  name: string;
  icon: string;
  enabled: boolean;
  definition: AutomationDefinition;
  catalog: AutomationOrigin | null;
  waiting: number;
  runs: number;
  createdAt: string;
  updatedAt: string;
}

type StoredRunStatus = AutomationRunStatus | 'skipped';

interface Row {
  id: string;
  user_id: string;
  created_by: string;
  runs_as: string;
  name: string;
  icon: string;
  enabled: boolean;
  definition: unknown;
  catalog_id: string | null;
  catalog_version: number | null;
  waiting: number;
  runs: number;
  created_at: Date;
  updated_at: Date;
}

const toRecord = (r: Row): AutomationRecord => ({
  id: r.id,
  userId: r.user_id,
  createdBy: r.created_by,
  runsAs: r.runs_as,
  name: r.name,
  icon: r.icon,
  enabled: r.enabled,
  definition: parseAutomationDefinition(r.definition),
  catalog:
    r.catalog_id && r.catalog_version ? { id: r.catalog_id, version: r.catalog_version } : null,
  waiting: r.waiting,
  runs: r.runs,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});

const SELECT = `SELECT a.*,
  (SELECT count(*)::int FROM automation_runs r WHERE r.automation_id = a.id AND r.status = 'waiting')
    AS waiting,
  (SELECT count(*)::int FROM automation_runs r WHERE r.automation_id = a.id AND r.status <> 'skipped')
    AS runs
  FROM automations a`;

@Injectable()
export class PgAutomationRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async list(userId: string): Promise<AutomationRecord[]> {
    const r = await this.pool.query<Row>(
      `${SELECT} WHERE a.user_id = $1 ORDER BY a.created_at, a.id`,
      [userId]
    );
    return r.rows.map(toRecord);
  }

  async find(userId: string, id: string): Promise<AutomationRecord | null> {
    const r = await this.pool.query<Row>(`${SELECT} WHERE a.user_id = $1 AND a.id = $2::uuid`, [
      userId,
      id,
    ]);
    const row = r.rows.at(0);
    return row ? toRecord(row) : null;
  }

  /** Owners with at least one automation that is switched on. */
  async activeOwners(): Promise<string[]> {
    const r = await this.pool.query<{ user_id: string }>(
      `SELECT DISTINCT user_id FROM automations WHERE enabled`
    );
    return r.rows.map((x) => x.user_id);
  }

  async create(input: {
    userId: string;
    createdBy: string;
    name: string;
    icon: string;
    definition: AutomationDefinition;
    catalog?: AutomationOrigin;
  }): Promise<string> {
    const r = await this.pool.query<{ id: string }>(
      `INSERT INTO automations (user_id, created_by, runs_as, name, icon, definition, catalog_id, catalog_version)
       VALUES ($1, $2, $2, $3, $4, $5::jsonb, $6, $7) RETURNING id`,
      [
        input.userId,
        input.createdBy,
        input.name,
        input.icon,
        JSON.stringify(input.definition),
        input.catalog?.id ?? null,
        input.catalog?.version ?? null,
      ]
    );
    return r.rows.at(0)?.id ?? '';
  }

  async update(
    userId: string,
    id: string,
    patch: {
      name?: string;
      icon?: string;
      enabled?: boolean;
      definition?: AutomationDefinition;
      catalog?: AutomationOrigin;
      runsAs?: string;
    }
  ): Promise<void> {
    await this.pool.query(
      `UPDATE automations SET name = COALESCE($3, name), icon = COALESCE($4, icon),
              enabled = COALESCE($5, enabled), definition = COALESCE($6::jsonb, definition),
              catalog_id = COALESCE($7, catalog_id),
              catalog_version = COALESCE($8, catalog_version),
              runs_as = COALESCE($9, runs_as),
              updated_at = now()
        WHERE user_id = $1 AND id = $2::uuid`,
      [
        userId,
        id,
        patch.name ?? null,
        patch.icon ?? null,
        patch.enabled ?? null,
        patch.definition ? JSON.stringify(patch.definition) : null,
        patch.catalog?.id ?? null,
        patch.catalog?.version ?? null,
        patch.runsAs ?? null,
      ]
    );
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const r = await this.pool.query(
      `DELETE FROM automations WHERE user_id = $1 AND id = $2::uuid`,
      [userId, id]
    );
    return (r.rowCount ?? 0) > 0;
  }

  /** Claims the one run of this automation for this document; null when it already exists. */
  async claim(automationId: string, documentId: string): Promise<string | null> {
    const r = await this.pool.query<{ id: string }>(
      `INSERT INTO automation_runs (automation_id, document_id, status)
       VALUES ($1::uuid, $2::uuid, 'running') ON CONFLICT DO NOTHING RETURNING id`,
      [automationId, documentId]
    );
    return r.rows.at(0)?.id ?? null;
  }

  async finish(runId: string, status: StoredRunStatus, steps: readonly string[]): Promise<void> {
    await this.pool.query(`UPDATE automation_runs SET status = $2, log = $3 WHERE id = $1::uuid`, [
      runId,
      status,
      steps.join('\n'),
    ]);
  }

  /** Marks documents as handled without doing anything (they were there before). */
  async skip(automationId: string, documentIds: readonly string[]): Promise<void> {
    await this.pool.query(
      `INSERT INTO automation_runs (automation_id, document_id, status)
       SELECT $1::uuid, d, 'skipped' FROM unnest($2::uuid[]) AS d ON CONFLICT DO NOTHING`,
      [automationId, [...documentIds]]
    );
  }

  /** Lets the automation look at skipped and failed documents again. */
  async reopen(automationId: string): Promise<void> {
    await this.pool.query(
      `DELETE FROM automation_runs WHERE automation_id = $1::uuid AND status IN ('skipped', 'failed')`,
      [automationId]
    );
  }

  /** Runs cut off by a restart: not repeated, because their actions may already have happened. */
  async failInterrupted(): Promise<void> {
    await this.pool.query(
      `UPDATE automation_runs
          SET status = 'failed', log = concat_ws(E'\n', NULLIF(log, ''), 'Durch einen Neustart unterbrochen')
        WHERE status = 'running' AND created_at < now() - interval '10 minutes'`
    );
  }

  async runs(
    userId: string,
    filter: { automationId?: string; runId?: string; waiting?: boolean },
    limit = 50
  ): Promise<AutomationRunDto[]> {
    const r = await this.pool.query<{
      id: string;
      automation_id: string;
      document_id: string;
      title: string;
      status: AutomationRunStatus;
      log: string;
      created_at: Date;
    }>(
      `SELECT r.id, r.automation_id, r.document_id, r.status, r.log, r.created_at,
              ${DOCUMENT_TITLE_SQL} AS title
         FROM automation_runs r
         JOIN automations a ON a.id = r.automation_id
         JOIN documents d ON d.id = r.document_id AND d.user_id = a.user_id
        WHERE a.user_id = $1 AND r.status <> 'skipped'
          AND ($2::uuid IS NULL OR r.automation_id = $2::uuid)
          AND ($3::uuid IS NULL OR r.id = $3::uuid)
          AND (NOT $4::boolean OR r.status = 'waiting')
        ORDER BY r.created_at DESC LIMIT $5`,
      [userId, filter.automationId ?? null, filter.runId ?? null, filter.waiting === true, limit]
    );
    return r.rows.map((x) => ({
      id: x.id,
      automationId: x.automation_id,
      documentId: x.document_id,
      documentTitle: x.title,
      status: x.status,
      steps: x.log ? x.log.split('\n') : [],
      createdAt: x.created_at.toISOString(),
    }));
  }

  /** Takes a waiting question for answering; false when someone else was faster. */
  async take(runId: string): Promise<boolean> {
    const r = await this.pool.query(
      `UPDATE automation_runs SET status = 'running' WHERE id = $1::uuid AND status = 'waiting'`,
      [runId]
    );
    return (r.rowCount ?? 0) > 0;
  }

  async emailOf(personId: string): Promise<string | null> {
    const r = await this.pool.query<{ email: string | null }>(
      `SELECT email FROM "user" WHERE id = $1`,
      [personId]
    );
    return r.rows.at(0)?.email ?? null;
  }
}
