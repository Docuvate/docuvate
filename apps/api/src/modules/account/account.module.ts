// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { InvitationAcceptRateLimitService } from '../auth/infrastructure/invitation-accept-rate-limit.service.js';
import { DeleteOwnAccountUseCase } from './application/delete-own-account.use-case.js';
import { ExportOwnDataUseCase } from './application/export-own-data.use-case.js';
import { OwnerConfirmation } from './application/owner-confirmation.js';
import { AccountController } from './presentation/account.controller.js';

/** What people do with their own account: take their data, or leave. */
@Module({
  controllers: [AccountController],
  providers: [
    DeleteOwnAccountUseCase,
    ExportOwnDataUseCase,
    InvitationAcceptRateLimitService,
    OwnerConfirmation,
  ],
  exports: [OwnerConfirmation],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- NestJS module host
export class AccountModule {}
