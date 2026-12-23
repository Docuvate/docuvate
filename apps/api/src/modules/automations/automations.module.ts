// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { ConnectorsModule } from '../connectors/connectors.module.js';
import { DocumentRegionsModule } from '../document-regions/document-regions.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { ExtractionSchemasModule } from '../extraction-schemas/extraction-schemas.module.js';
import { LabelsModule } from '../labels/labels.module.js';
import { AgentsService } from './application/agents.service.js';
import { AutomationActionsService } from './application/automation-actions.service.js';
import { AutomationsService } from './application/automations.service.js';
import { PgAgentRepository } from './infrastructure/pg-agent.repository.js';
import { PgAutomationRepository } from './infrastructure/pg-automation.repository.js';
import { AgentsController, AutomationsController } from './presentation/automations.controller.js';

/** Automations (event, conditions, actions, question) and the agents they can give orders to. */
@Module({
  imports: [
    ConnectorsModule,
    DocumentRegionsModule,
    DocumentsModule,
    ExtractionSchemasModule,
    LabelsModule,
  ],
  controllers: [AutomationsController, AgentsController],
  providers: [
    PgAutomationRepository,
    PgAgentRepository,
    AgentsService,
    AutomationActionsService,
    AutomationsService,
  ],
  exports: [AgentsService],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class AutomationsModule {}
