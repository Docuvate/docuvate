// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentFieldValuesPageDto } from '@docuvate/contracts';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { IsOptional, IsUUID } from 'class-validator';

import {
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { DocumentFactsService } from '../application/document-facts.service.js';

class FieldValuesQueryDto {
  @IsOptional()
  @IsUUID()
  after?: string;
}

@ApiDocuvateController('schemas')
@Controller('field-values')
@UseGuards(AuthGuard)
export class FieldValuesController {
  constructor(private readonly facts: DocumentFactsService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'listDocumentFieldValues',
    summary: 'Current field values of all documents, in pages of 500',
  })
  list(
    @Session() session: AuthSession,
    @Query() query: FieldValuesQueryDto
  ): Promise<DocumentFieldValuesPageDto> {
    return this.facts.valuesPage(session.user.id, query.after ?? null);
  }
}
