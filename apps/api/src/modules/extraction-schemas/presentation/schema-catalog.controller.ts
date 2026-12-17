// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';

import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { ForbiddenError, ValidationError } from '../../../shared/domain/errors.js';
import { isInstanceAdmin } from '../../../shared/domain/user-authorization-subject.js';
import {
  AuthGuard,
  type AuthSession,
  AuthSubject,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  ReviewSchemaSubmissionRequestDto,
  SubmitSchemaRequestDto,
} from '../../../shared/presentation/dtos/extraction-schemas.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { SchemaCatalogService } from '../application/schema-catalog.service.js';

const SUBMISSION_ID = /^c-[a-z0-9]{8,32}$/;

/** Schema marketplace: shipped and community schemas, submissions and their review. */
@ApiDocuvateController('settings')
@Controller('schema-catalog')
@UseGuards(AuthGuard)
export class SchemaCatalogController {
  constructor(private readonly catalog: SchemaCatalogService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'getSchemaMarket',
    summary: 'Schemas in the marketplace with adoption counts',
  })
  market() {
    return this.catalog.market();
  }

  @Post('submissions')
  @ApiDocuvateRoute({
    operationId: 'submitSchema',
    summary: 'Submit one of your schemas to the marketplace for review',
  })
  submit(@Session() session: AuthSession, @Body() body: SubmitSchemaRequestDto) {
    return this.catalog.submit(session.user.id, session.user.id, body);
  }

  @Get('submissions/mine')
  @ApiDocuvateRoute({
    operationId: 'listMySchemaSubmissions',
    summary: 'Your submissions and their review status',
  })
  mine(@Session() session: AuthSession) {
    return this.catalog.mine(session.user.id);
  }

  @Get('submissions/pending')
  @ApiDocuvateRoute({
    operationId: 'listPendingSchemaSubmissions',
    summary: 'Submissions waiting for review (instance administrators)',
  })
  pending(@AuthSubject() subject: AuthorizationSubject) {
    this.requireAdmin(subject);
    return this.catalog.pending();
  }

  @Post('submissions/:id/review')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'reviewSchemaSubmission',
    summary: 'Publish or reject a submission (instance administrators)',
  })
  async review(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Body() body: ReviewSchemaSubmissionRequestDto
  ): Promise<void> {
    this.requireAdmin(subject);
    if (!SUBMISSION_ID.test(id)) throw new ValidationError('schemaCatalog.errors.notPending');
    await this.catalog.review(id, session.user.id, body.decision, (body.note ?? '').trim());
  }

  private requireAdmin(subject: AuthorizationSubject): void {
    if (!isInstanceAdmin(subject)) throw new ForbiddenError('admin.errors.adminRequired');
  }
}
