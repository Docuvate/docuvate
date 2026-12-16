// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ForbiddenError } from '../../../shared/domain/errors.js';
import { AdminGuard } from '../../../shared/infrastructure/auth/admin.guard.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  isTokenSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  CreateWorkspaceInvitationRequestDto,
  InviteAccountMemberRequestDto,
  RenameAccountRequestDto,
  SetAccountMemberRoleRequestDto,
} from '../../../shared/presentation/dtos/accounts.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { isUuid } from '../../document-regions/domain/parse-uuid.js';
import {
  type AccountMemberItem,
  type AccountRole,
  AccountsService,
  type AccountSummary,
  type OperatorAccountItem,
} from '../application/accounts.service.js';

function roleOf(session: AuthSession): AccountRole {
  return session.user.accountRole ?? 'owner';
}

/** Managing members needs a signed-in account owner or admin, never an access token. */
function assertAccountAdmin(session: AuthSession): void {
  if (isTokenSession(session) || roleOf(session) === 'member') {
    throw new ForbiddenError('accounts.errors.adminRequired');
  }
}

@ApiDocuvateController('account')
@Controller('account')
@UseGuards(AuthGuard)
export class AccountController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @ApiDocuvateRoute({ operationId: 'getAccount', summary: 'Get the current workspace' })
  get(@Session() session: AuthSession): Promise<AccountSummary> {
    return this.accounts.get(session.user.id, roleOf(session));
  }

  @Patch()
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'renameAccount', summary: 'Rename the current workspace' })
  async rename(@Session() session: AuthSession, @Body() body: RenameAccountRequestDto) {
    assertAccountAdmin(session);
    await this.accounts.rename(session.user.id, body.name);
  }

  @Get('members')
  @ApiDocuvateRoute({
    operationId: 'listAccountMembers',
    summary: 'List members and pending invitations of the current workspace',
  })
  async members(@Session() session: AuthSession): Promise<{ items: AccountMemberItem[] }> {
    return { items: await this.accounts.listMembers(session.user.id) };
  }

  @Post('members')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'inviteAccountMember',
    summary: 'Invite a person into the current workspace',
  })
  async invite(@Session() session: AuthSession, @Body() body: InviteAccountMemberRequestDto) {
    assertAccountAdmin(session);
    await this.accounts.invite({
      accountId: session.user.id,
      actorUserId: actorIdOf(session),
      email: body.email,
      name: body.name ?? '',
      role: body.role ?? 'member',
    });
  }

  @Patch('members/:userId')
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'setAccountMemberRole', summary: 'Change a member role' })
  async setRole(
    @Session() session: AuthSession,
    @Param('userId') userId: string,
    @Body() body: SetAccountMemberRoleRequestDto
  ) {
    assertAccountAdmin(session);
    await this.accounts.setRole(session.user.id, userId, body.role);
  }

  @Delete('members/:userId')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'removeAccountMember',
    summary: 'Remove a member from the current workspace',
  })
  async remove(@Session() session: AuthSession, @Param('userId') userId: string) {
    assertAccountAdmin(session);
    await this.accounts.remove(session.user.id, userId);
  }

  @Post('invitations/:id/resend')
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'resendAccountInvitation', summary: 'Resend an invitation' })
  async resend(@Session() session: AuthSession, @Param('id') id: string) {
    assertAccountAdmin(session);
    await this.accounts.resendInvitation(
      session.user.id,
      isUuid(id) ? id : '',
      actorIdOf(session)
    );
  }

  @Delete('invitations/:id')
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'revokeAccountInvitation', summary: 'Revoke an invitation' })
  async revoke(@Session() session: AuthSession, @Param('id') id: string) {
    assertAccountAdmin(session);
    await this.accounts.revokeInvitation(session.user.id, isUuid(id) ? id : '');
  }
}

@ApiDocuvateController('admin')
@Controller('admin/accounts')
@UseGuards(AuthGuard, AdminGuard)
export class AdminAccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'listAdminAccounts',
    summary: 'List all workspaces of this installation',
  })
  async list(): Promise<{ items: OperatorAccountItem[] }> {
    return { items: await this.accounts.listAll() };
  }

  @Post()
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'inviteToNewWorkspace',
    summary: 'Invite a person who gets a new workspace of their own',
  })
  async create(
    @Session() session: AuthSession,
    @Body() body: CreateWorkspaceInvitationRequestDto
  ) {
    await this.accounts.inviteToNewWorkspace({
      actorUserId: actorIdOf(session),
      email: body.email,
      name: body.name ?? '',
    });
  }
}
