// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { ExtractionFeedbackModule } from '../extraction-feedback/extraction-feedback.module.js';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module.js';
import { MlPipelineAdminService } from './application/ml-pipeline-admin.service.js';
import { MlSuggestionsService } from './application/ml-suggestions.service.js';
import { SchemaRankerService } from './application/schema-ranker.service.js';
import { ML_RELEASE_GATE, PRODUCTION_RELEASE_GATE } from './domain/ml-pipeline.js';
import { PgMlPipelineRepository } from './infrastructure/pg-ml-pipeline.repository.js';
import { WorkerMlCatalogClient } from './infrastructure/worker-ml-catalog.client.js';
import { MlPipelineController } from './presentation/ml-pipeline.controller.js';
import { MlSuggestionsController } from './presentation/ml-suggestions.controller.js';

@Module({
  imports: [FeatureFlagsModule, ExtractionFeedbackModule],
  controllers: [MlPipelineController, MlSuggestionsController],
  providers: [
    PgMlPipelineRepository,
    WorkerMlCatalogClient,
    MlPipelineAdminService,
    MlSuggestionsService,
    SchemaRankerService,
    // Tests replace this provider; there is no configuration that switches it off.
    { provide: ML_RELEASE_GATE, useValue: PRODUCTION_RELEASE_GATE },
  ],
  exports: [SchemaRankerService, WorkerMlCatalogClient, ML_RELEASE_GATE],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class MlPipelineModule {}
