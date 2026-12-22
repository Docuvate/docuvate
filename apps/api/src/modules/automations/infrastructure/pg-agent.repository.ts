// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AgentDto,
  AgentJobDto,
  AgentJobStatus,
  AgentRights,
  AgentScope,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { DOCUMENT_TITLE_SQL } from '../../../shared/infrastructure/database/document-title.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

export interface AgentRecord extends AgentDto {
  userId: string;
  tokenId: string;
}

interface Row {
  id: string;
  user_id: string;
  name: string;
  enabled: boolean;
  rights: AgentRights;
  scope: AgentScope;
  folder_id: string | null;
  tag_id: string | null;
  token_id: string;
  token_prefix: string;
  last_used_at: Date | null;
  created_at: Date;
}

const toRecord = (r: Row): AgentRecord => ({
  id: r.id,
  userId: r.user_id,
  tokenId: r.token_id,
  name: r.name,
  enabled: r.enabled,
  rights: r.rights,
  scope: r.scope,
  folderId: r.folder_id,
  labelId: r.tag_id,
  tokenPrefix: r.token_prefix,
  lastUsedAt: r.last_used_at?.toISOString() ?? null,
  createdAt: r.created_at.toISOString(),
});

const SELECT = `SELECT a.*, t.token_prefix, t.last_used_at
  FROM agents a JOIN personal_access_tokens t ON t.id = a.token_id AND t.revoked_at IS NULL`;

@Injectable()
export class PgAgentRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async list(userId: string): Promise<AgentRecord[]> {
    const r = await this.pool.query<Row>(
      `${SELECT} WHERE a.user_id = $1 ORDER BY a.created_at, a.id`,
      [userId]
    );
    return r.rows.map(toRecord);
  }

  async find(userId: string, id: string): Promise<AgentRecord | null> {
    const r = await this.pool.query<Row>(`${SELECT} WHERE a.user_id = $1 AND a.id = $2::uuid`, [
      userId,
      id,
    ]);
    const row = r.rows.at(0);
    return row ? toRecord(row) : null;
  }

  async byToken(tokenId: string): Promise<AgentRecord | null> {
    const r = await this.pool.query<Row>(`${SELECT} WHERE a.token_id = $1::uuid`, [tokenId]);
    const row = r.rows.at(0);
    return row ? toRecord(row) : null;
  }

  async create(userId: string, name: string, tokenId: string): Promise<string> {
    const r = await this.pool.query<{ id: string }>(
      `INSERT INTO agents (user_id, name, token_id) VALUES ($1, $2, $3::uuid) RETURNING id`,
      [userId, name, tokenId]
    );
    return r.rows.at(0)?.id ?? '';
  }

  async update(
    a: Pick<AgentRecord, 'id' | 'userId' | 'name' | 'enabled' | 'rights' | 'scope'> &
      Pick<AgentRecord, 'folderId' | 'labelId'>
  ): Promise<void> {
    await this.pool.query(
      `UPDATE agents SET name = $3, enabled = $4, rights = $5, scope = $6, folder_id = $7::uuid,
              tag_id = $8::uuid
        WHERE user_id = $1 AND id = $2::uuid`,
      [a.userId, a.id, a.name, a.enabled, a.rights, a.scope, a.folderId, a.labelId]
    );
  }

  /** The documents the agent may see, out of the given ones. */
  async visible(agent: AgentRecord, documentIds: readonly string[]): Promise<Set<string>> {
    const r = await this.pool.query<{ id: string }>(
      `WITH RECURSIVE tree AS (
         SELECT f.id FROM folders f WHERE f.id = $4::uuid AND f.user_id = $1
         UNION SELECT c.id FROM folders c JOIN tree ON c.parent_id = tree.id
       )
       SELECT d.id FROM documents d
        WHERE d.user_id = $1 AND d.id::text = ANY($2::text[])
          AND ($3 = 'all'
               OR ($3 = 'folder' AND d.folder_id IN (SELECT id FROM tree))
               OR ($3 = 'label' AND EXISTS (SELECT 1 FROM document_tags dt
                                             WHERE dt.document_id = d.id AND dt.tag_id = $5::uuid)))`,
      [agent.userId, [...documentIds], agent.scope, agent.folderId, agent.labelId]
    );
    return new Set(r.rows.map((x) => x.id));
  }

  async addJob(input: {
    agentId: string;
    documentId: string | null;
    automationId: string | null;
    order: string;
  }): Promise<string> {
    const r = await this.pool.query<{ id: string }>(
      `INSERT INTO agent_jobs (agent_id, document_id, automation_id, order_text)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4) RETURNING id`,
      [input.agentId, input.documentId, input.automationId, input.order]
    );
    return r.rows.at(0)?.id ?? '';
  }

  async jobs(
    userId: string,
    filter: { agentId?: string; jobId?: string; status?: AgentJobStatus },
    limit = 50
  ): Promise<AgentJobDto[]> {
    const r = await this.pool.query<{
      id: string;
      agent_id: string;
      document_id: string | null;
      title: string | null;
      order_text: string;
      automation_id: string | null;
      status: AgentJobStatus;
      result: string | null;
      created_at: Date;
      finished_at: Date | null;
    }>(
      `SELECT j.*, ${DOCUMENT_TITLE_SQL} AS title
         FROM agent_jobs j JOIN agents a ON a.id = j.agent_id
         LEFT JOIN documents d ON d.id = j.document_id
        WHERE a.user_id = $1 AND ($2::uuid IS NULL OR j.agent_id = $2::uuid)
          AND ($3::uuid IS NULL OR j.id = $3::uuid) AND ($4::text IS NULL OR j.status = $4)
        ORDER BY j.created_at DESC LIMIT $5`,
      [userId, filter.agentId ?? null, filter.jobId ?? null, filter.status ?? null, limit]
    );
    return r.rows.map((x) => ({
      id: x.id,
      agentId: x.agent_id,
      documentId: x.document_id,
      documentTitle: x.title,
      order: x.order_text,
      automationId: x.automation_id,
      status: x.status,
      result: x.result,
      createdAt: x.created_at.toISOString(),
      finishedAt: x.finished_at?.toISOString() ?? null,
    }));
  }

  /** Moves a job on only from the expected status, so two callers never both succeed. */
  async advance(
    jobId: string,
    from: AgentJobStatus,
    to: AgentJobStatus,
    result?: string
  ): Promise<boolean> {
    const r = await this.pool.query(
      `UPDATE agent_jobs SET status = $3, result = COALESCE($4, result),
              finished_at = CASE WHEN $3 = 'review' THEN NULL ELSE now() END
        WHERE id = $1::uuid AND status = $2`,
      [jobId, from, to, result ?? null]
    );
    return (r.rowCount ?? 0) > 0;
  }
}
