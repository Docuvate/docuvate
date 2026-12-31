// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';

import {
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  SetupLabelsRequestDto,
  SetupLabelsResponseDto,
  SetupOfferResponseDto,
  SetupProposalRequestDto,
  SetupProposalResponseDto,
  SetupUnsortedResponseDto,
} from '../../../shared/presentation/dtos/setup.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { SetupService } from '../application/setup.service.js';

/** Guided set-up: what fits the documents, and the labels the person has agreed to. */
@ApiDocuvateController('settings')
@Controller('setup')
@UseGuards(AuthGuard)
export class SetupController {
  constructor(private readonly setup: SetupService) {}

  @Get('offer')
  @ApiDocuvateRoute({
    operationId: 'getSetupOffer',
    summary: 'Proposal for kinds of documents that came in without a schema',
  })
  async offer(@Session() session: AuthSession): Promise<SetupOfferResponseDto> {
    return { proposal: await this.setup.offer(session.user.id) };
  }

  @Get('unsorted')
  @ApiDocuvateRoute({
    operationId: 'listUnsortedDocuments',
    summary: 'Documents in the inbox without a label, each with its most likely schema',
  })
  unsorted(@Session() session: AuthSession): Promise<SetupUnsortedResponseDto> {
    return this.setup.unsorted(session.user.id);
  }

  @Post('proposals')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'proposeSetup',
    summary: 'Schemas, labels and folders that fit the given documents',
  })
  proposals(
    @Session() session: AuthSession,
    @Body() body: SetupProposalRequestDto
  ): Promise<SetupProposalResponseDto> {
    return this.setup.proposals(session.user.id, body.documentIds);
  }

  @Post('labels')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'ensureSetupLabels',
    summary: 'Return the labels with these names and create the missing ones',
  })
  async labels(
    @Session() session: AuthSession,
    @Body() body: SetupLabelsRequestDto
  ): Promise<SetupLabelsResponseDto> {
    return { items: await this.setup.labels(session.user.id, body.labels) };
  }
}
