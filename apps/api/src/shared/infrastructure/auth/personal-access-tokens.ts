// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createHash, randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../database/tokens.js';

/** Read tokens may call GET routes and read-only MCP tools; write tokens may change data. */
export type PersonalAccessTokenScope = 'read' | 'write';

export interface PersonalAccessTokenRecord {
  id: string;
  name: string;
  prefix: string;
  scope: PersonalAccessTokenScope;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
}

interface ResolvedPersonalAccessToken {
  id: string;
  scope: PersonalAccessTokenScope;
  /** The key of an agent: works on the MCP endpoint only, within the agent's rights. */
  isAgent: boolean;
  user: { id: string; email: string; name: string };
}

/** Every token starts with this, so the guard can tell it from a service key. */
const PERSONAL_ACCESS_TOKEN_PREFIX = 'dvt_';
const MAX_TOKENS_PER_USER = 25;

export function isPersonalAccessToken(raw: string | undefined): raw is string {
  return typeof raw === 'string' && raw.startsWith(PERSONAL_ACCESS_TOKEN_PREFIX) && raw.length > 20;
}

function hashPersonalAccessToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function newToken(): string {
  return PERSONAL_ACCESS_TOKEN_PREFIX + randomBytes(32).toString('base64url');
}

interface TokenRow {
  id: string;
  name: string;
  token_prefix: string;
  scope: PersonalAccessTokenScope;
  created_at: Date;
  expires_at: Date | null;
  last_used_at: Date | null;
}

function toRecord(row: TokenRow): PersonalAccessTokenRecord {
  return {
    id: row.id,
    name: row.name,
    prefix: row.token_prefix,
    scope: row.scope,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at?.toISOString() ?? null,
    lastUsedAt: row.last_used_at?.toISOString() ?? null,
  };
}

export class PersonalAccessTokenLimitError extends Error {
  constructor() {
    super('personal access token limit reached');
    this.name = 'PersonalAccessTokenLimitError';
  }
}

@Injectable()
export class PersonalAccessTokenRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async create(
    userId: string,
    input: { name: string; scope: PersonalAccessTokenScope; expiresAt: Date | null }
  ): Promise<{ token: string; record: PersonalAccessTokenRecord }> {
    const active = await this.pool.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM personal_access_tokens
       WHERE user_id = $1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`,
      [userId]
    );
    if (Number(active.rows.at(0)?.n ?? '0') >= MAX_TOKENS_PER_USER) {
      throw new PersonalAccessTokenLimitError();
    }
    const token = newToken();
    const result = await this.pool.query<TokenRow>(
      `INSERT INTO personal_access_tokens (user_id, name, token_hash, token_prefix, scope, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, token_prefix, scope, created_at, expires_at, last_used_at`,
      [
        userId,
        input.name,
        hashPersonalAccessToken(token),
        token.slice(0, PERSONAL_ACCESS_TOKEN_PREFIX.length + 6),
        input.scope,
        input.expiresAt,
      ]
    );
    const row = result.rows.at(0);
    if (!row) throw new Error('personal access token insert returned no row');
    return { token, record: toRecord(row) };
  }

  /** Keys of the person; the keys of agents are shown with the agent. */
  async list(userId: string): Promise<PersonalAccessTokenRecord[]> {
    const result = await this.pool.query<TokenRow>(
      `SELECT id, name, token_prefix, scope, created_at, expires_at, last_used_at
       FROM personal_access_tokens
       WHERE user_id = $1 AND revoked_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM agents a WHERE a.token_id = personal_access_tokens.id)
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows.map(toRecord);
  }

  async revoke(userId: string, id: string): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE personal_access_tokens SET revoked_at = now()
       WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
      [id, userId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async setScope(id: string, scope: PersonalAccessTokenScope): Promise<void> {
    await this.pool.query(`UPDATE personal_access_tokens SET scope = $2 WHERE id = $1`, [
      id,
      scope,
    ]);
  }

  /** Deletes the key; an agent that uses it is deleted with it. */
  async remove(id: string): Promise<void> {
    await this.pool.query(`DELETE FROM personal_access_tokens WHERE id = $1`, [id]);
  }

  /** The active token for this secret, or null. Records when it was last used (once a minute). */
  async resolve(token: string): Promise<ResolvedPersonalAccessToken | null> {
    const result = await this.pool.query<{
      id: string;
      scope: PersonalAccessTokenScope;
      is_agent: boolean;
      user_id: string;
      email: string;
      name: string;
    }>(
      `WITH used AS (
         UPDATE personal_access_tokens
         SET last_used_at = CASE
           WHEN last_used_at IS NULL OR last_used_at < now() - interval '1 minute' THEN now()
           ELSE last_used_at END
         WHERE token_hash = $1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())
         RETURNING id, user_id, scope
       )
       SELECT used.id, used.scope,
              EXISTS (SELECT 1 FROM agents a WHERE a.token_id = used.id) AS is_agent,
              u.id AS user_id, u.email, u.name
       FROM used JOIN "user" u ON u.id = used.user_id`,
      [hashPersonalAccessToken(token)]
    );
    const row = result.rows.at(0);
    return row
      ? {
          id: row.id,
          scope: row.scope,
          isAgent: row.is_agent,
          user: { id: row.user_id, email: row.email, name: row.name },
        }
      : null;
  }
}
