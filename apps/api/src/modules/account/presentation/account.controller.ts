// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, HttpCode, Post, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

import { AuthGuard, type AuthSession, Session } from '../../../shared/infrastructure/auth/auth.guard.js';
import { DeleteOwnAccountUseCase } from '../application/delete-own-account.use-case.js';
import { ExportOwnDataUseCase } from '../application/export-own-data.use-case.js';
import { OwnerConfirmation } from '../application/owner-confirmation.js';
import { ConfirmOwnerDto } from './account.dto.js';

/** Browser-only, like password reset: not part of the public API. */
@ApiExcludeController()
@Controller('account')
@UseGuards(AuthGuard)
export class AccountController {
  constructor(
    private readonly exportData: ExportOwnDataUseCase,
    private readonly deleteAccount: DeleteOwnAccountUseCase,
    private readonly confirmation: OwnerConfirmation
  ) {}

  @Post('export')
  @HttpCode(200)
  async export(
    @Session() session: AuthSession,
    @Body() body: ConfirmOwnerDto
  ): Promise<StreamableFile> {
    const userId = await this.confirmation.assert(session, body);
    const own = session.user.id === userId || session.user.ownsScope === true;
    const zip = await this.exportData.execute(userId, own ? session.user.id : null);
    return new StreamableFile(zip, {
      type: 'application/zip',
      disposition: 'attachment; filename="docuvate-daten.zip"',
    });
  }

  @Post('delete')
  @HttpCode(204)
  async remove(@Session() session: AuthSession, @Body() body: ConfirmOwnerDto): Promise<void> {
    await this.deleteAccount.execute(await this.confirmation.assert(session, body));
  }
}
