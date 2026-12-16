// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  ActivateExtractionSchemaVersionRequestDto,
  CreateExtractionSchemaRequestDto,
  DataViewQueryDto,
  PublishDataRowsRequestDto,
  PublishExtractionSchemaRequestDto,
  UpdateExtractionSchemaRequestDto,
} from '../../../shared/presentation/dtos/extraction-schemas.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { DataViewService } from '../application/data-view.service.js';
import { ExtractionSchemaService } from '../application/extraction-schema.use-cases.js';

@ApiDocuvateController('settings')
@Controller('extraction-schemas')
@UseGuards(AuthGuard)
export class ExtractionSchemasController {
  constructor(
    private readonly schemas: ExtractionSchemaService,
    private readonly dataViews: DataViewService
  ) {}

  @Get(':id/data')
  @ApiDocuvateRoute({
    operationId: 'getSchemaDataView',
    summary: 'Structured data of the documents a schema applies to (current or published)',
  })
  data(@Session() session: AuthSession, @Param('id') id: string, @Query() query: DataViewQueryDto) {
    return this.dataViews.view(session.user.id, id, query.layer ?? 'current');
  }

  @Get(':id/quality')
  @ApiDocuvateRoute({
    operationId: 'getSchemaQuality',
    summary: 'Extraction quality per field, measured on confirmations and corrections',
  })
  quality(@Session() session: AuthSession, @Param('id') id: string) {
    return this.dataViews.quality(session.user.id, id);
  }

  @Post(':id/data/publish')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'publishSchemaData',
    summary: 'Publish current values of documents as immutable revisions',
  })
  publishData(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: PublishDataRowsRequestDto
  ) {
    return this.dataViews.publish(session.user.id, id, body.documentIds);
  }

  @Get(':id/data/:documentId/revisions')
  @ApiDocuvateRoute({
    operationId: 'listSchemaDataRevisions',
    summary: 'Published revisions of one document for a schema',
  })
  async dataRevisions(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Param('documentId') documentId: string
  ) {
    return { items: await this.dataViews.revisions(session.user.id, id, documentId) };
  }

  @Get()
  @ApiDocuvateRoute({ operationId: 'listExtractionSchemas', summary: 'List extraction schemas' })
  async list(@Session() session: AuthSession) {
    return { items: await this.schemas.list(session.user.id) };
  }

  @Post()
  @ApiDocuvateRoute({
    operationId: 'createExtractionSchema',
    summary: 'Create an extraction schema',
  })
  create(@Session() session: AuthSession, @Body() body: CreateExtractionSchemaRequestDto) {
    return this.schemas.create(session.user.id, body);
  }

  @Get(':id')
  @ApiDocuvateRoute({ operationId: 'getExtractionSchema', summary: 'Get an extraction schema' })
  get(@Session() session: AuthSession, @Param('id') id: string) {
    return this.schemas.get(session.user.id, id);
  }

  @Patch(':id')
  @ApiDocuvateRoute({
    operationId: 'updateExtractionSchema',
    summary: 'Update name, description or draft of an extraction schema',
  })
  update(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: UpdateExtractionSchemaRequestDto
  ) {
    return this.schemas.update(session.user.id, id, body);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'publishExtractionSchema',
    summary: 'Publish the draft as a new active version',
  })
  publish(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: PublishExtractionSchemaRequestDto
  ) {
    return this.schemas.publish(session.user.id, id, body.note);
  }

  @Post(':id/activate')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'activateExtractionSchemaVersion',
    summary: 'Make an earlier version active again',
  })
  activate(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: ActivateExtractionSchemaVersionRequestDto
  ) {
    return this.schemas.activate(session.user.id, id, body.version);
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @ApiDocuvateRoute({
    operationId: 'deactivateExtractionSchema',
    summary: 'Stop recognition for the schema',
  })
  deactivate(@Session() session: AuthSession, @Param('id') id: string) {
    return this.schemas.deactivate(session.user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiDocuvateRoute({
    operationId: 'deleteExtractionSchema',
    summary: 'Delete an extraction schema',
  })
  async remove(@Session() session: AuthSession, @Param('id') id: string): Promise<void> {
    await this.schemas.delete(session.user.id, id);
  }
}
