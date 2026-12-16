// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { ForbiddenError, NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { deliverUserInvitation } from '../../admin/application/send-user-invitation.js';
import {
  USER_INVITATION_REPOSITORY,
  type UserInvitationRepository,
} from '../../admin/domain/user-invitation.types.js';
import { INSTANCE_ROLE_MEMBER } from '../../auth/domain/instance-role.constants.js';
import type { UserInvitationMailerPort } from '../../auth/domain/invite-mailer.port.js';
import { createUserInvitationMailer } from '../../auth/infrastructure/mail/user-invitation-mailer.factory.js';

export type AccountRole = 'owner' | 'admin' | 'member';

export interface AccountSummary {
  id: string;
  name: string;
  role: AccountRole;
  memberCount: number;
  memberLimit: number;
}

export interface AccountMemberItem {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  status: 'active' | 'invited';
  lastLoginAt: string | null;
}

export interface OperatorAccountItem {
  id: string;
  name: string;
  ownerEmail: string;
  memberCount: number;
  documentCount: number;
  createdAt: string;
}

function accountMemberLimit(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number(env.DOCUVATE_ACCOUNT_MEMBER_LIMIT ?? 25);
  return Number.isInteger(n) && n >= 1 ? n : 25;
}

@Injectable()
export class AccountsService {
  private readonly mailer: UserInvitationMailerPort = createUserInvitationMailer();

  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    @Inject(USER_INVITATION_REPOSITORY) private readonly invitations: UserInvitationRepository
  ) {}

  async get(accountId: string, role: AccountRole): Promise<AccountSummary> {
    const owner = await this.pool.query<{ name: string; account_name: string | null }>(
      `SELECT u.name, a.name AS account_name
       FROM "user" u LEFT JOIN accounts a ON a.id = u.id
       WHERE u.id = $1`,
      [accountId]
    );
    const row = owner.rows.at(0);
    if (!row) throw new NotFoundError('Account');
    return {
      id: accountId,
      name: row.account_name ?? row.name,
      role,
      memberCount: await this.countSeats(accountId),
      memberLimit: accountMemberLimit(),
    };
  }

  async rename(accountId: string, name: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO accounts (id, name) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
      [accountId, name.trim()]
    );
  }

  async listMembers(accountId: string): Promise<AccountMemberItem[]> {
    const members = await this.pool.query<{
      id: string;
      name: string;
      email: string;
      role: 'owner' | 'admin' | 'member';
      last_login_at: Date | null;
    }>(
      `SELECT u.id, u.name, u.email,
              CASE WHEN u.id = $1 THEN 'owner' ELSE am.role END AS role,
              (SELECT MAX(s."updatedAt") FROM session s WHERE s."userId" = u.id) AS last_login_at
       FROM "user" u
       LEFT JOIN account_members am ON am.user_id = u.id
       WHERE u.id = $1 OR am.account_id = $1
       ORDER BY (u.id = $1) DESC, lower(u.name)`,
      [accountId]
    );
    const invited = await this.pool.query<{
      id: string;
      invitee_name: string;
      invitee_email: string;
      account_role: 'admin' | 'member' | null;
    }>(
      `SELECT id, invitee_name, invitee_email, account_role
       FROM user_invitations
       WHERE account_id = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
       ORDER BY created_at DESC`,
      [accountId]
    );
    return [
      ...members.rows.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        status: 'active' as const,
        lastLoginAt: m.last_login_at ? m.last_login_at.toISOString() : null,
      })),
      ...invited.rows.map((i) => ({
        id: i.id,
        name: i.invitee_name,
        email: i.invitee_email,
        role: i.account_role ?? 'member',
        status: 'invited' as const,
        lastLoginAt: null,
      })),
    ];
  }

  async invite(input: {
    accountId: string;
    actorUserId: string;
    email: string;
    name: string;
    role: 'admin' | 'member';
  }): Promise<void> {
    const email = input.email.trim().toLowerCase();
    if (!email.includes('@')) throw new ValidationError('admin.errors.invalidEmail');
    const taken = await this.pool.query(`SELECT 1 FROM "user" WHERE lower(email) = $1`, [email]);
    if (taken.rows[0]) throw new ValidationError('admin.errors.emailAlreadyRegistered');
    if (await this.invitations.findActiveByInviteeEmail(email)) {
      throw new ValidationError('admin.errors.invitationAlreadyPending');
    }
    if ((await this.countSeats(input.accountId)) >= accountMemberLimit()) {
      throw new ValidationError('accounts.errors.memberLimit');
    }
    await deliverUserInvitation({
      invitations: this.invitations,
      mailer: this.mailer,
      email,
      invitedName: input.name.trim() || email,
      assignedRole: INSTANCE_ROLE_MEMBER,
      invitedByUserId: input.actorUserId,
      accountId: input.accountId,
      accountRole: input.role,
    });
  }

  /** Operator: invite a person who gets a new workspace of their own. */
  async inviteToNewWorkspace(input: {
    actorUserId: string;
    email: string;
    name: string;
  }): Promise<void> {
    const email = input.email.trim().toLowerCase();
    if (!email.includes('@')) throw new ValidationError('admin.errors.invalidEmail');
    const taken = await this.pool.query(`SELECT 1 FROM "user" WHERE lower(email) = $1`, [email]);
    if (taken.rows[0]) throw new ValidationError('admin.errors.emailAlreadyRegistered');
    if (await this.invitations.findActiveByInviteeEmail(email)) {
      throw new ValidationError('admin.errors.invitationAlreadyPending');
    }
    await deliverUserInvitation({
      invitations: this.invitations,
      mailer: this.mailer,
      email,
      invitedName: input.name.trim() || email,
      assignedRole: INSTANCE_ROLE_MEMBER,
      invitedByUserId: input.actorUserId,
    });
  }

  async resendInvitation(accountId: string, invitationId: string, actorUserId: string) {
    const pending = await this.requireOwnInvitation(accountId, invitationId);
    await deliverUserInvitation({
      invitations: this.invitations,
      mailer: this.mailer,
      email: pending.email,
      invitedName: pending.invitedName,
      assignedRole: pending.assignedRole,
      invitedByUserId: actorUserId,
      accountId,
      accountRole: pending.accountRole,
    });
  }

  async revokeInvitation(accountId: string, invitationId: string): Promise<void> {
    const pending = await this.requireOwnInvitation(accountId, invitationId);
    await this.invitations.revokeById(pending.id);
  }

  async setRole(accountId: string, userId: string, role: 'admin' | 'member'): Promise<void> {
    const result = await this.pool.query(
      `UPDATE account_members SET role = $3 WHERE account_id = $1 AND user_id = $2`,
      [accountId, userId, role]
    );
    if (result.rowCount === 0) {
      // The owner's role is fixed.
      throw userId === accountId
        ? new ForbiddenError('accounts.errors.ownerFixed')
        : new NotFoundError('Member');
    }
  }

  async remove(accountId: string, userId: string): Promise<void> {
    if (userId === accountId) throw new ForbiddenError('accounts.errors.ownerFixed');
    const result = await this.pool.query(
      `DELETE FROM account_members WHERE account_id = $1 AND user_id = $2`,
      [accountId, userId]
    );
    if (result.rowCount === 0) throw new NotFoundError('Member');
    // The person keeps the login and gets an empty personal workspace; sessions stay valid.
  }

  async listAll(): Promise<OperatorAccountItem[]> {
    const result = await this.pool.query<{
      id: string;
      name: string;
      email: string;
      members: number;
      documents: number;
      created_at: Date;
    }>(
      `SELECT u.id,
              COALESCE(a.name, u.name) AS name,
              u.email,
              1 + (SELECT COUNT(*)::int FROM account_members am WHERE am.account_id = u.id) AS members,
              (SELECT COUNT(*)::int FROM documents d WHERE d.user_id = u.id) AS documents,
              u."createdAt" AS created_at
       FROM "user" u
       LEFT JOIN accounts a ON a.id = u.id
       WHERE NOT EXISTS (SELECT 1 FROM account_members am WHERE am.user_id = u.id)
       ORDER BY u."createdAt" DESC`
    );
    return result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      ownerEmail: r.email,
      memberCount: r.members,
      documentCount: r.documents,
      createdAt: r.created_at.toISOString(),
    }));
  }

  private async countSeats(accountId: string): Promise<number> {
    const result = await this.pool.query<{ n: number }>(
      `SELECT (1 + (SELECT COUNT(*) FROM account_members WHERE account_id = $1)
                 + (SELECT COUNT(*) FROM user_invitations
                    WHERE account_id = $1 AND accepted_at IS NULL AND revoked_at IS NULL
                      AND expires_at > now()))::int AS n`,
      [accountId]
    );
    return result.rows[0]?.n ?? 1;
  }

  private async requireOwnInvitation(accountId: string, invitationId: string) {
    const found = await this.invitations.findActiveById(invitationId);
    if (found?.accountId !== accountId) {
      throw new ValidationError('admin.errors.noPendingInvitation');
    }
    return found;
  }
}
