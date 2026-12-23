// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { MarketplaceModule } from '../marketplace/marketplace.module.js';
import { RecognizedFieldsModule } from '../recognized-fields/recognized-fields.module.js';
import { CalendarFeedService } from './application/calendar-feed.service.js';
import { DataViewService } from './application/data-view.service.js';
import { DeadlineRemindersService } from './application/deadline-reminders.service.js';
import { DeadlinesService } from './application/deadlines.service.js';
import { DocumentFactsService } from './application/document-facts.service.js';
import { ExtractionSchemaService } from './application/extraction-schema.use-cases.js';
import { PersonScopeResolver } from './application/person-scope.js';
import { PgCalendarFeedRepository } from './infrastructure/pg-calendar-feed.repository.js';
import { PgDataViewRepository } from './infrastructure/pg-data-view.repository.js';
import { PgDeadlineRepository } from './infrastructure/pg-deadline.repository.js';
import { PgDeadlineReminderRepository } from './infrastructure/pg-deadline-reminder.repository.js';
import { PgDocumentFactsRepository } from './infrastructure/pg-document-facts.repository.js';
import { PgExtractionSchemaRepository } from './infrastructure/pg-extraction-schema.repository.js';
import {
  CalendarFeedController,
  CalendarIcsController,
  DeadlineRemindersController,
  DeadlinesController,
} from './presentation/deadlines.controller.js';
import { ExtractionSchemasController } from './presentation/extraction-schemas.controller.js';
import { FieldValuesController } from './presentation/field-values.controller.js';

@Module({
  imports: [MarketplaceModule, RecognizedFieldsModule],
  controllers: [
    ExtractionSchemasController,
    DeadlinesController,
    CalendarFeedController,
    CalendarIcsController,
    DeadlineRemindersController,
    FieldValuesController,
  ],
  providers: [
    PgExtractionSchemaRepository,
    PgDataViewRepository,
    ExtractionSchemaService,
    DataViewService,
    PgDeadlineRepository,
    DeadlinesService,
    PgCalendarFeedRepository,
    CalendarFeedService,
    PersonScopeResolver,
    PgDeadlineReminderRepository,
    DeadlineRemindersService,
    PgDocumentFactsRepository,
    DocumentFactsService,
  ],
  exports: [
    PgExtractionSchemaRepository,
    DataViewService,
    DocumentFactsService,
    PersonScopeResolver,
  ],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ExtractionSchemasModule {}
