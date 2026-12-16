// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AccountsService } from '../../src/modules/accounts/application/accounts.service.js';
import { PgUserInvitationRepository } from '../../src/modules/admin/infrastructure/pg-user-invitation.repository.js';
import { InstallationMembershipService } from '../../src/modules/auth/infrastructure/installation-membership.service.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

describe('accounts (integration)', () => {
  const pool = getIntegrationPool();
  const membership = new InstallationMembershipService(pool);
  const service = new AccountsService(pool, new PgUserInvitationRepository(pool));

  async function addUser(id: string): Promise<void> {
    await pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
       VALUES ($1, $1, $1 || '@example.com', true, now(), now())`,
      [id]
    );
  }

  beforeAll(async () => {
    await pool.query(`DELETE FROM user_invitations`);
    await pool.query(`DELETE FROM "user"`);
    await addUser('owner');
    await addUser('mate');
    await addUser('other');
  });

  afterAll(async () => {
    await closeIntegrationPool();
  });

  it('a user without membership works on their own account as owner', async () => {
    const m = await membership.loadForUser('owner');
    expect(m.accountId).toBe('owner');
    expect(m.accountRole).toBe('owner');
  });

  it('a member works on the account of the owner, with the member role', async () => {
    await pool.query(
      `INSERT INTO account_members (user_id, account_id, role) VALUES ('mate', 'owner', 'member')`
    );
    const m = await membership.loadForUser('mate');
    expect(m.accountId).toBe('owner');
    expect(m.accountRole).toBe('member');
    // The other user is not affected.
    expect((await membership.loadForUser('other')).accountId).toBe('other');
  });

  it('lists the owner first, then members and pending invitations', async () => {
    await pool.query(`INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
      VALUES ('inviter', 'inviter', 'inviter@example.com', true, now(), now()) ON CONFLICT DO NOTHING`);
    await pool.query(
      `INSERT INTO user_invitations (invitee_email, invitee_name, assigned_role, invited_by_user_id,
                                     token_hash, expires_at, account_id, account_role)
       VALUES ('new@example.com', 'New', 'installation_member', 'owner', 'h1',
               now() + interval '1 day', 'owner', 'admin')`
    );
    const items = await service.listMembers('owner');
    expect(items.map((i) => [i.id === 'owner' ? 'owner' : i.email, i.role, i.status])).toEqual([
      ['owner', 'owner', 'active'],
      ['mate@example.com', 'member', 'active'],
      ['new@example.com', 'admin', 'invited'],
    ]);
    expect((await service.get('owner', 'owner')).memberCount).toBe(3);
  });

  it('only revokes invitations of the own account', async () => {
    const other = await pool.query<{ id: string }>(
      `INSERT INTO user_invitations (invitee_email, invitee_name, assigned_role, invited_by_user_id,
                                     token_hash, expires_at)
       VALUES ('solo@example.com', 'Solo', 'installation_member', 'owner', 'h2',
               now() + interval '1 day')
       RETURNING id`
    );
    await expect(service.revokeInvitation('owner', other.rows[0]?.id ?? '')).rejects.toThrow();
  });

  it('keeps the owner fixed and returns a removed member to their own account', async () => {
    await expect(service.setRole('owner', 'owner', 'member')).rejects.toThrow();
    await expect(service.remove('owner', 'owner')).rejects.toThrow();
    await service.remove('owner', 'mate');
    expect((await membership.loadForUser('mate')).accountId).toBe('mate');
  });

  it('the operator list shows one row per account, not per member', async () => {
    await pool.query(
      `INSERT INTO account_members (user_id, account_id, role) VALUES ('mate', 'owner', 'admin')`
    );
    const ids = (await service.listAll()).map((a) => a.id);
    expect(ids).toContain('owner');
    expect(ids).not.toContain('mate');
  });
});
