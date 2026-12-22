// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';

import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import {
  AuthGuard,
  type AuthSession,
  AuthSubject,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import { OkResponseDto } from '../../../shared/presentation/dtos/common.dto.js';
import { MlFieldSuggestionResponseDto } from '../../../shared/presentation/dtos/ml-pipeline.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { MlSuggestionsService } from '../application/ml-suggestions.service.js';

@ApiDocuvateController('documents')
@Controller('documents')
@UseGuards(AuthGuard)
export class MlSuggestionsController {
  constructor(private readonly suggestions: MlSuggestionsService) {}

  @Get(':id/ml-suggestions')
  @ApiOkResponse({ type: [MlFieldSuggestionResponseDto] })
  @ApiDocuvateRoute({
    operationId: 'listMlSuggestions',
    summary: 'Field values proposed for review, with their source box',
  })
  async list(
    @Param('id', ParseUUIDPipe) id: string,
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject
  ): Promise<MlFieldSuggestionResponseDto[]> {
    return this.suggestions.list(id, session.user.id, subject);
  }

  @Post(':id/ml-suggestions/:suggestionId/accept')
  @HttpCode(200)
  @ApiOkResponse({ type: OkResponseDto })
  @ApiDocuvateRoute({ operationId: 'acceptMlSuggestion', summary: 'Take over a proposed value' })
  async accept(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string,
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject
  ): Promise<OkResponseDto> {
    await this.suggestions.decide(id, session.user.id, subject, suggestionId, 'accepted');
    return { ok: true };
  }

  @Post(':id/ml-suggestions/:suggestionId/reject')
  @HttpCode(200)
  @ApiOkResponse({ type: OkResponseDto })
  @ApiDocuvateRoute({ operationId: 'rejectMlSuggestion', summary: 'Dismiss a proposed value' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('suggestionId', ParseUUIDPipe) suggestionId: string,
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject
  ): Promise<OkResponseDto> {
    await this.suggestions.decide(id, session.user.id, subject, suggestionId, 'rejected');
    return { ok: true };
  }
}
