// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, HttpCode, Inject, Post, StreamableFile, UseGuards } from '@nestjs/common';
import type pg from 'pg';

import { ForbiddenError } from '../../../shared/domain/errors.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { InvitationAcceptRateLimitService } from '../../auth/infrastructure/invitation-accept-rate-limit.service.js';
import { assertConfirmed } from '../application/confirm-owner.js';
import { DeleteOwnAccountUseCase } from '../application/delete-own-account.use-case.js';
import { ExportOwnDataUseCase } from '../application/export-own-data.use-case.js';
import { ConfirmOwnerDto } from './account.dto.js';

@ApiDocuvateController('account')
@Controller('account')
@UseGuards(AuthGuard)
export class AccountController {
  constructor(
    private readonly exportData: ExportOwnDataUseCase,
    private readonly deleteAccount: DeleteOwnAccountUseCase,
    private readonly attempts: InvitationAcceptRateLimitService,
    @Inject(PG_POOL) private readonly pool: pg.Pool
  ) {}

  @Post('export')
  @HttpCode(200)
  @ApiDocuvateRoute({ operationId: 'exportOwnData', summary: 'Download all own data as a ZIP' })
  async export(
    @Session() session: AuthSession,
    @Body() body: ConfirmOwnerDto
  ): Promise<StreamableFile> {
    const userId = await this.confirmed(session, body);
    const zip = await this.exportData.execute(userId, session.user.id === userId);
    return new StreamableFile(zip, {
      type: 'application/zip',
      disposition: 'attachment; filename="docuvate-daten.zip"',
    });
  }

  @Post('delete')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'deleteOwnAccount',
    summary: 'Delete the own account with everything that belongs to it',
  })
  async remove(@Session() session: AuthSession, @Body() body: ConfirmOwnerDto): Promise<void> {
    await this.deleteAccount.execute(await this.confirmed(session, body));
  }

  /** Only a person in a browser, never an access token or service key. */
  private async confirmed(session: AuthSession, body: ConfirmOwnerDto): Promise<string> {
    if (/^(pat|service):/.test(session.session.id)) {
      throw new ForbiddenError('account.errors.sessionRequired');
    }
    const userId = actorIdOf(session);
    await this.attempts.assertAllowed(`account:${userId}`);
    await assertConfirmed(this.pool, userId, body);
    return userId;
  }
}
