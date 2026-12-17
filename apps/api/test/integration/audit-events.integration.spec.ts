import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  listAuditEvents,
  pruneAuditEvents,
  recordAuditEvent,
} from '../../src/shared/infrastructure/audit/audit-log.js';
import { AdminGuard } from '../../src/shared/infrastructure/auth/admin.guard.js';
import { httpExecutionContext } from '../../src/shared/infrastructure/auth/nest-execution-context.spec-util.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

describe('audit events (integration)', () => {
  const pool = getIntegrationPool();

  async function clear(): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('docuvate.audit_retention', 'on', true)`);
      await client.query('DELETE FROM audit_events');
      await client.query('COMMIT');
    } finally {
      client.release();
    }
  }

  beforeAll(clear);
  afterAll(async () => {
    await clear();
    await closeIntegrationPool();
  });

  it('records and lists events newest first, with paging and actor filter', async () => {
    await recordAuditEvent(pool, {
      actorId: 'admin-1',
      actorKind: 'user',
      action: 'PATCH /v1/admin/users/:userId/role',
      targetType: 'userId',
      targetId: 'u-2',
      outcome: 'success',
      clientAddress: '203.0.113.7',
    });
    await recordAuditEvent(pool, {
      actorId: 'member-1',
      actorKind: 'token',
      action: 'access-token.create',
      outcome: 'success',
    });
    const all = (await listAuditEvents(pool, { limit: 50 })).filter((e) =>
      ['admin-1', 'member-1'].includes(e.actorId ?? '')
    );
    expect(all.map((e) => e.action)).toEqual([
      'access-token.create',
      'PATCH /v1/admin/users/:userId/role',
    ]);
    expect(all[1]).toMatchObject({ targetId: 'u-2', clientAddress: '203.0.113.7' });
    const older = await listAuditEvents(pool, { limit: 50, before: all[0]?.occurredAt });
    expect(older.map((e) => e.actorId)).toContain('admin-1');
    expect(older.map((e) => e.actorId)).not.toContain('member-1');
    expect(
      (await listAuditEvents(pool, { limit: 10, actorId: 'member-1' })).map((e) => e.action)
    ).toEqual(['access-token.create']);
  });

  it('is append-only: updates and deletes fail outside retention', async () => {
    await expect(pool.query(`UPDATE audit_events SET outcome = 'failed'`)).rejects.toThrow(
      /append-only/
    );
    await expect(pool.query(`DELETE FROM audit_events`)).rejects.toThrow(/append-only/);
  });

  it('retention deletes only old events', async () => {
    const client = await pool.connect();
    try {
      // Backdate one row the way only a superuser could (trigger disabled for this statement).
      await client.query('ALTER TABLE audit_events DISABLE TRIGGER audit_events_append_only');
      await client.query(
        `UPDATE audit_events SET occurred_at = now() - interval '500 days' WHERE actor_id = 'admin-1'`
      );
      await client.query('ALTER TABLE audit_events ENABLE TRIGGER audit_events_append_only');
    } finally {
      client.release();
    }
    expect(await pruneAuditEvents(pool, 400)).toBe(1);
    const left = (await listAuditEvents(pool, { limit: 50 })).map((e) => e.actorId);
    expect(left).toContain('member-1');
    expect(left).not.toContain('admin-1');
  });

  it('AdminGuard records denied attempts', async () => {
    const guard = new AdminGuard(pool);
    const context = httpExecutionContext({
      method: 'POST',
      ip: '198.51.100.4',
      routeOptions: { url: '/v1/admin/users/:userId/ban' },
      params: { userId: 'victim' },
      authSession: { user: { id: 'member-9' }, session: { id: 's1' } },
      authSubject: {
        kind: 'user',
        id: 'member-9',
        tenantId: 'member-9',
        roles: ['member'],
        claims: [],
      },
    });
    expect(() => guard.canActivate(context)).toThrow();
    await new Promise((resolve) => setTimeout(resolve, 200));
    const latest = (await listAuditEvents(pool, { limit: 50, actorId: 'member-9' }))[0];
    expect(latest).toMatchObject({
      actorId: 'member-9',
      outcome: 'denied',
      action: 'POST /v1/admin/users/:userId/ban',
      targetId: 'victim',
      clientAddress: '198.51.100.4',
    });
  });
});
