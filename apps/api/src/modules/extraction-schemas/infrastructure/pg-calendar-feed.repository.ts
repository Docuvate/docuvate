// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

/** One calendar link per person; creating a new one replaces (and thereby revokes) the old. */
@Injectable()
export class PgCalendarFeedRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async replace(userId: string, tokenHash: string): Promise<Date> {
    const result = await this.pool.query<{ created_at: Date }>(
      `INSERT INTO public.calendar_feeds (user_id, token_hash) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE
         SET token_hash = EXCLUDED.token_hash, created_at = now(), last_fetched_at = NULL
       RETURNING created_at`,
      [userId, tokenHash]
    );
    const row = result.rows.at(0);
    if (!row) throw new Error('calendar feed not stored');
    return row.created_at;
  }

  async find(userId: string): Promise<{ createdAt: Date; lastFetchedAt: Date | null } | null> {
    const result = await this.pool.query<{ created_at: Date; last_fetched_at: Date | null }>(
      `SELECT created_at, last_fetched_at FROM public.calendar_feeds WHERE user_id = $1`,
      [userId]
    );
    const row = result.rows.at(0);
    return row ? { createdAt: row.created_at, lastFetchedAt: row.last_fetched_at } : null;
  }

  async delete(userId: string): Promise<void> {
    await this.pool.query(`DELETE FROM public.calendar_feeds WHERE user_id = $1`, [userId]);
  }

  /** The owner of a token, and marks the fetch. */
  async ownerOf(tokenHash: string): Promise<string | null> {
    const result = await this.pool.query<{ user_id: string }>(
      `UPDATE public.calendar_feeds SET last_fetched_at = now()
        WHERE token_hash = $1 RETURNING user_id`,
      [tokenHash]
    );
    return result.rows.at(0)?.user_id ?? null;
  }
}
