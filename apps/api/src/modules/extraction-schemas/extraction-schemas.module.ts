// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { RecognizedFieldsModule } from '../recognized-fields/recognized-fields.module.js';
import { ExtractionSchemaService } from './application/extraction-schema.use-cases.js';
import { PgExtractionSchemaRepository } from './infrastructure/pg-extraction-schema.repository.js';
import { ExtractionSchemasController } from './presentation/extraction-schemas.controller.js';

@Module({
  imports: [RecognizedFieldsModule],
  controllers: [ExtractionSchemasController],
  providers: [PgExtractionSchemaRepository, ExtractionSchemaService],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ExtractionSchemasModule {}
