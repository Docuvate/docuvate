// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { USER_INVITATION_REPOSITORY } from '../admin/domain/user-invitation.types.js';
import { PgUserInvitationRepository } from '../admin/infrastructure/pg-user-invitation.repository.js';
import { AccountsService } from './application/accounts.service.js';
import { AccountController, AdminAccountsController } from './presentation/account.controller.js';

/** Workspaces (accounts): members, invitations into a workspace, operator overview. */
@Module({
  controllers: [AccountController, AdminAccountsController],
  providers: [
    { provide: USER_INVITATION_REPOSITORY, useClass: PgUserInvitationRepository },
    AccountsService,
  ],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class AccountsModule {}
