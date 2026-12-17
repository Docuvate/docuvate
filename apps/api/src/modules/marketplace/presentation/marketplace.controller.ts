// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';

import { ValidationError } from '../../../shared/domain/errors.js';
import { AdminGuard } from '../../../shared/infrastructure/auth/admin.guard.js';
import {
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  AdoptLabelSetRequestDto,
  ReviewMarketplaceSubmissionRequestDto,
  SubmitMarketplaceRequestDto,
} from '../../../shared/presentation/dtos/marketplace.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { MarketplaceService } from '../application/marketplace.service.js';

const SUBMISSION_ID = /^c-[a-z0-9]{8,32}$/;
const ENTRY_ID = /^[a-z0-9][a-z0-9_-]{1,40}$/;

/** Marketplace: shipped and community schemas and label sets, submissions and their review. */
@ApiDocuvateController('settings')
@Controller('marketplace')
@UseGuards(AuthGuard)
export class MarketplaceController {
  constructor(private readonly marketplace: MarketplaceService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'getMarketplace',
    summary: 'Schemas and label sets in the marketplace with adoption counts',
  })
  list() {
    return this.marketplace.list();
  }

  @Post('label-sets/:id/adopt')
  @ApiDocuvateRoute({
    operationId: 'adoptLabelSet',
    summary: 'Create the labels of a label set that the workspace does not have yet',
  })
  adoptLabelSet(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: AdoptLabelSetRequestDto
  ) {
    if (!ENTRY_ID.test(id)) throw new ValidationError('marketplace.errors.unknownEntry');
    return this.marketplace.adoptLabelSet(session.user.id, id, body.labels);
  }

  @Post('submissions')
  @ApiDocuvateRoute({
    operationId: 'submitToMarketplace',
    summary: 'Submit a schema or a set of labels to the marketplace for review',
  })
  submit(@Session() session: AuthSession, @Body() body: SubmitMarketplaceRequestDto) {
    return this.marketplace.submit(session.user.id, session.user.id, body);
  }

  @Get('submissions/mine')
  @ApiDocuvateRoute({
    operationId: 'listMyMarketplaceSubmissions',
    summary: 'Your submissions and their review status',
  })
  mine(@Session() session: AuthSession) {
    return this.marketplace.mine(session.user.id);
  }

  @Get('submissions/pending')
  @ApiDocuvateRoute({
    operationId: 'listPendingMarketplaceSubmissions',
    summary: 'Submissions waiting for review (instance administrators)',
  })
  @UseGuards(AdminGuard)
  pending() {
    return this.marketplace.pending();
  }

  @Post('submissions/:id/review')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'reviewMarketplaceSubmission',
    summary: 'Publish or reject a submission (instance administrators)',
  })
  @UseGuards(AdminGuard)
  async review(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: ReviewMarketplaceSubmissionRequestDto
  ): Promise<void> {
    if (!SUBMISSION_ID.test(id)) throw new ValidationError('marketplace.errors.notPending');
    await this.marketplace.review(id, session.user.id, body.decision, (body.note ?? '').trim());
  }
}
