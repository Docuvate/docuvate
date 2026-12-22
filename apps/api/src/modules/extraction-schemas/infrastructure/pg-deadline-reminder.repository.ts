// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';

interface ReminderKey {
  documentId: string;
  fieldKey: string;
  date: string;
}

@Injectable()
export class PgDeadlineReminderRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async settings(
    userId: string
  ): Promise<{ enabled: boolean; email: string | null; timeZone: string | null }> {
    const result = await this.pool.query<{
      enabled: boolean | null;
      email: string | null;
      time_zone: string | null;
    }>(
      `SELECT s.enabled, s.time_zone, u.email FROM "user" u
         LEFT JOIN deadline_reminder_settings s ON s.user_id = u.id
        WHERE u.id = $1`,
      [userId]
    );
    const row = result.rows.at(0);
    return {
      enabled: row?.enabled === true,
      email: row?.email ?? null,
      timeZone: row?.time_zone ?? null,
    };
  }

  async save(userId: string, s: { enabled: boolean; timeZone: string | null }): Promise<void> {
    await this.pool.query(
      `INSERT INTO deadline_reminder_settings (user_id, enabled, time_zone) VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE
         SET enabled = EXCLUDED.enabled, time_zone = EXCLUDED.time_zone, updated_at = now()`,
      [userId, s.enabled, s.timeZone]
    );
  }

  /** People who opted in, with their address and time zone. */
  async recipients(): Promise<{ userId: string; email: string; timeZone: string | null }[]> {
    const result = await this.pool.query<{
      user_id: string;
      email: string;
      time_zone: string | null;
    }>(
      `SELECT s.user_id, s.time_zone, u.email FROM deadline_reminder_settings s
         JOIN "user" u ON u.id = s.user_id
        WHERE s.enabled AND btrim(COALESCE(u.email, '')) <> ''`
    );
    return result.rows.map((r) => ({ userId: r.user_id, email: r.email, timeZone: r.time_zone }));
  }

  /**
   * Claims reminders for one person; returns the keys this call claimed (not sent before and not
   * claimed by another replica at the same time).
   */
  async claim(userId: string, keys: readonly ReminderKey[]): Promise<ReminderKey[]> {
    if (keys.length === 0) return [];
    const result = await this.pool.query<{ document_id: string; field_key: string; d: string }>(
      `INSERT INTO deadline_reminders_sent (user_id, document_id, field_key, deadline_date)
       SELECT $1, k.document_id::uuid, k.field_key, k.d::date
         FROM unnest($2::text[], $3::text[], $4::text[]) AS k(document_id, field_key, d)
       ON CONFLICT DO NOTHING
       RETURNING document_id::text, field_key, to_char(deadline_date, 'YYYY-MM-DD') AS d`,
      [userId, keys.map((k) => k.documentId), keys.map((k) => k.fieldKey), keys.map((k) => k.date)]
    );
    return result.rows.map((r) => ({
      documentId: r.document_id,
      fieldKey: r.field_key,
      date: r.d,
    }));
  }

  /** Gives claims back when the mail could not be sent, so the next run retries. */
  async release(userId: string, keys: readonly ReminderKey[]): Promise<void> {
    if (keys.length === 0) return;
    await this.pool.query(
      `DELETE FROM deadline_reminders_sent
        WHERE user_id = $1
          AND (document_id::text, field_key, to_char(deadline_date, 'YYYY-MM-DD')) IN
              (SELECT * FROM unnest($2::text[], $3::text[], $4::text[]))`,
      [userId, keys.map((k) => k.documentId), keys.map((k) => k.fieldKey), keys.map((k) => k.date)]
    );
  }
}
