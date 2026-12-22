// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';

import { AdminGuard } from '../../../shared/infrastructure/auth/admin.guard.js';
import {
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import { OkResponseDto } from '../../../shared/presentation/dtos/common.dto.js';
import {
  ActivateMlProfileRequestDto,
  CreateMlProfileRequestDto,
  MlPipelineStateResponseDto,
  MlProfileValidationResponseDto,
  SetMlCandidateRequestDto,
} from '../../../shared/presentation/dtos/ml-pipeline.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { MlPipelineAdminService } from '../application/ml-pipeline-admin.service.js';

/** Installation-wide ML framework selection. Changes are audited by the admin interceptor. */
@ApiDocuvateController('settings')
@Controller('settings/ml-pipeline')
@UseGuards(AuthGuard, AdminGuard)
export class MlPipelineController {
  constructor(private readonly admin: MlPipelineAdminService) {}

  @Get()
  @ApiOkResponse({ type: MlPipelineStateResponseDto })
  @ApiDocuvateRoute({ operationId: 'getMlPipeline', summary: 'ML framework profiles and state' })
  async state(@Session() session: AuthSession): Promise<MlPipelineStateResponseDto> {
    return this.admin.state(session.user.id);
  }

  @Post('profiles')
  @HttpCode(200)
  @ApiOkResponse({ type: MlProfileValidationResponseDto })
  @ApiDocuvateRoute({ operationId: 'createMlProfile', summary: 'Save a new profile revision' })
  async create(
    @Session() session: AuthSession,
    @Body() body: CreateMlProfileRequestDto
  ): Promise<MlProfileValidationResponseDto> {
    return this.admin.createProfile(session.user.id, body);
  }

  @Post('profiles/:revision/validate')
  @HttpCode(200)
  @ApiOkResponse({ type: MlProfileValidationResponseDto })
  @ApiDocuvateRoute({ operationId: 'validateMlProfile', summary: 'Check a profile revision' })
  async validate(
    @Param('revision', ParseIntPipe) revision: number
  ): Promise<MlProfileValidationResponseDto> {
    return this.admin.validate(revision);
  }

  @Put('candidate')
  @ApiOkResponse({ type: OkResponseDto })
  @ApiDocuvateRoute({
    operationId: 'setMlCandidate',
    summary: 'Run a revision in shadow or review',
  })
  async candidate(
    @Session() session: AuthSession,
    @Body() body: SetMlCandidateRequestDto
  ): Promise<OkResponseDto> {
    await this.admin.setCandidate(
      session.user.id,
      body.revision ?? null,
      body.mode,
      body.expectedStateVersion,
      body.enableInOwnWorkspace
    );
    return { ok: true };
  }

  @Put('active')
  @ApiOkResponse({ type: OkResponseDto })
  @ApiDocuvateRoute({
    operationId: 'activateMlProfile',
    summary: 'Activate or roll back to a profile revision',
  })
  async activate(
    @Session() session: AuthSession,
    @Body() body: ActivateMlProfileRequestDto
  ): Promise<OkResponseDto> {
    await this.admin.activate(session.user.id, body.revision, body.expectedStateVersion);
    return { ok: true };
  }
}
