// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

export type AuditActorKind = 'user' | 'token' | 'service' | 'system';
export type AuditOutcome = 'success' | 'denied' | 'failed';

export interface AuditEventInput {
  actorId: string | null;
  actorKind: AuditActorKind;
  scopeId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  outcome: AuditOutcome;
  clientAddress?: string | null;
}

interface AuditEventRecord extends Required<AuditEventInput> {
  id: string;
  occurredAt: string;
}

/**
 * Writes one row to the append-only audit_events table. Never throws: a failed audit write must
 * not turn a successful action into an error, so failures are logged instead.
 */
export async function recordAuditEvent(
  pool: pg.Pool | pg.PoolClient,
  event: AuditEventInput
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO public.audit_events
         (actor_id, actor_kind, scope_id, action, target_type, target_id, outcome, client_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        event.actorId,
        event.actorKind,
        event.scopeId ?? null,
        event.action.slice(0, 200),
        event.targetType ?? null,
        event.targetId?.slice(0, 200) ?? null,
        event.outcome,
        event.clientAddress ?? null,
      ]
    );
  } catch (error) {
    console.error('audit event not recorded', event.action, error);
  }
}

export async function listAuditEvents(
  pool: pg.Pool,
  options: { limit: number; before?: string | null; actorId?: string | null }
): Promise<AuditEventRecord[]> {
  const rows = await pool.query<{
    id: string;
    occurred_at: string;
    actor_id: string | null;
    actor_kind: AuditActorKind;
    scope_id: string | null;
    action: string;
    target_type: string | null;
    target_id: string | null;
    outcome: AuditOutcome;
    client_address: string | null;
  }>(
    // Microsecond precision, so paging with `before` never skips events of the same millisecond.
    `SELECT id, to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS occurred_at,
            actor_id, actor_kind, scope_id, action, target_type, target_id, outcome,
            client_address
       FROM public.audit_events
      WHERE ($2::timestamptz IS NULL OR occurred_at < $2::timestamptz)
        AND ($3::text IS NULL OR actor_id = $3::text)
      ORDER BY occurred_at DESC
      LIMIT $1`,
    [options.limit, options.before ?? null, options.actorId ?? null]
  );
  return rows.rows.map((r) => ({
    id: r.id,
    occurredAt: r.occurred_at,
    actorId: r.actor_id,
    actorKind: r.actor_kind,
    scopeId: r.scope_id,
    action: r.action,
    targetType: r.target_type,
    targetId: r.target_id,
    outcome: r.outcome,
    clientAddress: r.client_address,
  }));
}

/** Deletes events older than `days` (the only deletion the append-only trigger allows). */
export async function pruneAuditEvents(pool: pg.Pool, days: number): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('docuvate.audit_retention', 'on', true)`);
    const result = await client.query(
      `DELETE FROM public.audit_events WHERE occurred_at < now() - make_interval(days => $1)`,
      [days]
    );
    await client.query('COMMIT');
    return result.rowCount ?? 0;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
