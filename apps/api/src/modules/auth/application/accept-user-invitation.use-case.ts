// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import { ValidationError } from '../../../shared/domain/errors.js';
import { parseOptionalEnum } from '../../../shared/domain/row-parse.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { hashInvitationToken } from '../../admin/domain/user-invitation.tokens.js';
import {
  INSTALLATION_DB_ROLE_ADMIN,
  INSTALLATION_DB_ROLE_MEMBER,
} from '../domain/installation.constants.js';
import { dbRoleToInstanceRole } from '../domain/installation-authorization.js';
import { INSTANCE_ROLE_ADMIN } from '../domain/instance-role.constants.js';
import { enforcePasswordPolicy } from './enforce-password-policy.js';
import { PasswordPolicyService } from './password-policy.service.js';
import { provisionInvitedUser } from './provision-invited-user.js';

@Injectable()
export class AcceptUserInvitationUseCase {
  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    private readonly passwordPolicy: PasswordPolicyService
  ) {}

  async execute(input: { token: string; password: string }): Promise<void> {
    const policy = await this.passwordPolicy.getPolicy();
    await enforcePasswordPolicy(policy, input.password);
    const tokenHash = hashInvitationToken(input.token.trim());
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const locked = await client.query<{
        id: string;
        email: string;
        invited_name: string;
        assigned_role: string;
        invited_by_user_id: string;
        account_id: string | null;
        account_role: 'admin' | 'member' | null;
      }>(
        `SELECT id, invitee_email AS email, invitee_name AS invited_name, assigned_role, invited_by_user_id,
                account_id, account_role
         FROM user_invitations
         WHERE token_hash = $1
           AND accepted_at IS NULL
           AND revoked_at IS NULL
           AND expires_at > now()
         FOR UPDATE`,
        [tokenHash]
      );
      const row = locked.rows.at(0);
      if (row === undefined) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const inviter = await client.query<{ role: string }>(
        `SELECT r.role
         FROM installation_user_roles r
         WHERE r.user_id = $1
           AND NOT EXISTS (
             SELECT 1 FROM installation_user_suspensions s
             WHERE s.user_id = r.user_id
               AND (s.expires_at IS NULL OR s.expires_at > now())
           )`,
        [row.invited_by_user_id]
      );
      const inviterRole = inviter.rows[0]?.role;
      if (!inviterRole) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const assignedDbRole = parseOptionalEnum(row.assigned_role, [
        INSTALLATION_DB_ROLE_ADMIN,
        INSTALLATION_DB_ROLE_MEMBER,
      ]);
      if (!assignedDbRole) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const assignedRole = dbRoleToInstanceRole(assignedDbRole);
      if (assignedRole === INSTANCE_ROLE_ADMIN && inviterRole !== INSTALLATION_DB_ROLE_ADMIN) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM "user" WHERE lower(email) = $1 LIMIT 1`,
        [row.email.trim().toLowerCase()]
      );
      if (existing.rows[0]) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const claimed = await client.query<{ id: string }>(
        `UPDATE user_invitations
         SET accepted_at = now()
         WHERE id = $1 AND accepted_at IS NULL
         RETURNING id`,
        [row.id]
      );
      if (!claimed.rows[0]) {
        throw new ValidationError('admin.errors.invitationInvalid');
      }
      const { userId } = await provisionInvitedUser({
        pool: client,
        email: row.email,
        name: row.invited_name,
        role: assignedRole,
        password: input.password,
      });
      if (row.account_id) {
        // The account may have been removed since the invitation was sent.
        const account = await client.query(`SELECT 1 FROM "user" WHERE id = $1`, [row.account_id]);
        if (!account.rows[0]) {
          throw new ValidationError('admin.errors.invitationInvalid');
        }
        await client.query(
          `INSERT INTO account_members (user_id, account_id, role) VALUES ($1, $2, $3)`,
          [userId, row.account_id, row.account_role ?? 'member']
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
