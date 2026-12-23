// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AGENT_LIMITS,
  type AgentDto,
  type AgentJobDto,
  type SaveAgentRequest,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  PersonalAccessTokenLimitError,
  PersonalAccessTokenRepository,
} from '../../../shared/infrastructure/auth/personal-access-tokens.js';
import { type AgentRecord, PgAgentRepository } from '../infrastructure/pg-agent.repository.js';

const toDto = (a: AgentRecord): AgentDto => ({
  id: a.id,
  name: a.name,
  enabled: a.enabled,
  rights: a.rights,
  scope: a.scope,
  folderId: a.folderId,
  labelId: a.labelId,
  tokenPrefix: a.tokenPrefix,
  lastUsedAt: a.lastUsedAt,
  createdAt: a.createdAt,
});

/**
 * Agents are programs of the user (an AI assistant on their own computer, a script) that work with
 * a key of their own through MCP. Docuvate runs no model for them; it hands out orders, limits what
 * the key can see and do, and keeps results for approval.
 */
@Injectable()
export class AgentsService {
  constructor(
    private readonly agents: PgAgentRepository,
    private readonly tokens: PersonalAccessTokenRepository
  ) {}

  async list(userId: string): Promise<AgentDto[]> {
    return (await this.agents.list(userId)).map(toDto);
  }

  async create(
    userId: string,
    actorId: string,
    rawName: string
  ): Promise<{ agent: AgentDto; token: string }> {
    const existing = await this.agents.list(userId);
    if (existing.length >= AGENT_LIMITS.perOwner) throw new ConflictError('Zu viele Agenten');
    const name = this.name(rawName, existing);
    try {
      const { token, record } = await this.tokens.create(actorId, {
        name: `Agent: ${name}`.slice(0, 80),
        scope: 'read',
        expiresAt: null,
      });
      const id = await this.agents.create(userId, name, record.id);
      return { agent: toDto(await this.require(userId, id)), token };
    } catch (err: unknown) {
      if (err instanceof PersonalAccessTokenLimitError) {
        throw new ConflictError('accessTokens.errors.limit');
      }
      throw err;
    }
  }

  async update(userId: string, id: string, patch: SaveAgentRequest): Promise<AgentDto> {
    const agent = await this.require(userId, id);
    const scope = patch.scope ?? agent.scope;
    const next: AgentRecord = {
      ...agent,
      enabled: patch.enabled ?? agent.enabled,
      rights: patch.rights ?? agent.rights,
      scope,
      folderId: scope === 'folder' ? (patch.folderId ?? agent.folderId) : null,
      labelId: scope === 'label' ? (patch.labelId ?? agent.labelId) : null,
    };
    if (patch.name !== undefined) {
      const others = (await this.agents.list(userId)).filter((a) => a.id !== id);
      next.name = this.name(patch.name, others);
    }
    if (patch.scope !== undefined && scope !== 'all' && !next.folderId && !next.labelId) {
      throw new ValidationError('Bitte wählen, worauf der Agent Zugriff hat');
    }
    await this.agents.update(next);
    if (patch.rights !== undefined) {
      await this.tokens.setScope(agent.tokenId, patch.rights === 'act' ? 'write' : 'read');
    }
    return toDto(await this.require(userId, id));
  }

  /** Removes the agent and its key; open orders go with it. */
  async delete(userId: string, id: string): Promise<void> {
    const agent = await this.require(userId, id);
    await this.tokens.remove(agent.tokenId);
  }

  jobs(userId: string, agentId: string): Promise<AgentJobDto[]> {
    return this.agents.jobs(userId, { agentId });
  }

  async order(
    userId: string,
    agentId: string,
    input: { documentId?: string | null; order: string; automationId?: string | null }
  ): Promise<AgentJobDto> {
    const agent = await this.require(userId, agentId);
    const order = input.order.trim();
    if (!order || order.length > AGENT_LIMITS.orderMax) {
      throw new ValidationError('Bitte schreiben, was der Agent tun soll');
    }
    if (!agent.enabled) throw new ValidationError('Der Agent ist ausgeschaltet');
    const documentId = input.documentId ?? null;
    if (documentId && !(await this.agents.visible(agent, [documentId])).has(documentId)) {
      throw new ValidationError('Der Agent hat keinen Zugriff auf dieses Dokument');
    }
    const jobId = await this.agents.addJob({
      agentId,
      documentId,
      automationId: input.automationId ?? null,
      order,
    });
    return this.job(userId, jobId);
  }

  /** A person's decision about a result. */
  async decide(userId: string, jobId: string, accept: boolean): Promise<AgentJobDto> {
    await this.job(userId, jobId);
    if (!(await this.agents.advance(jobId, 'review', accept ? 'done' : 'rejected'))) {
      throw new ConflictError('Diese Aufgabe ist schon erledigt');
    }
    return this.job(userId, jobId);
  }

  reviews(userId: string): Promise<AgentJobDto[]> {
    return this.agents.jobs(userId, { status: 'review' }, 200);
  }

  /* ---------- called with the agent's own key ---------- */

  byToken(tokenId: string): Promise<AgentRecord | null> {
    return this.agents.byToken(tokenId);
  }

  visible(agent: AgentRecord, documentIds: readonly string[]): Promise<Set<string>> {
    return this.agents.visible(agent, documentIds);
  }

  openOrders(agent: AgentRecord): Promise<AgentJobDto[]> {
    return this.agents.jobs(agent.userId, { agentId: agent.id, status: 'open' });
  }

  /** The agent reports back. With the right "act" the job is finished, otherwise a person decides. */
  async submit(
    agent: AgentRecord,
    jobId: string,
    result: string,
    failed: boolean
  ): Promise<string> {
    const job = (await this.agents.jobs(agent.userId, { agentId: agent.id, jobId })).at(0);
    if (!job) throw new NotFoundError('Order');
    const status = failed ? 'failed' : agent.rights === 'act' ? 'done' : 'review';
    const text = result.trim().slice(0, AGENT_LIMITS.resultMax);
    if (!(await this.agents.advance(jobId, 'open', status, text))) {
      throw new ConflictError('The order is already finished');
    }
    return status;
  }

  private async job(userId: string, jobId: string): Promise<AgentJobDto> {
    const job = (await this.agents.jobs(userId, { jobId })).at(0);
    if (!job) throw new NotFoundError('Agent job');
    return job;
  }

  private async require(userId: string, id: string): Promise<AgentRecord> {
    const agent = await this.agents.find(userId, id);
    if (!agent) throw new NotFoundError('Agent');
    return agent;
  }

  private name(raw: string, others: readonly { name: string }[]): string {
    const name = raw.trim().slice(0, AGENT_LIMITS.nameMax);
    if (!name) throw new ValidationError('Der Agent braucht einen Namen');
    if (others.some((a) => a.name.toLowerCase() === name.toLowerCase())) {
      throw new ValidationError('Einen Agenten mit diesem Namen gibt es schon');
    }
    return name;
  }
}
