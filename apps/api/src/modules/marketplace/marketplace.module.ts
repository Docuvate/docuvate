// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { PgExtractionSchemaRepository } from '../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { LabelsModule } from '../labels/labels.module.js';
import { LabelSetOffersService } from './application/label-set-offers.service.js';
import { MarketplaceService } from './application/marketplace.service.js';
import { LabelSetMatcherClient } from './infrastructure/label-set-matcher.client.js';
import { PgLabelSetPapersRepository } from './infrastructure/pg-label-set-papers.repository.js';
import { PgMarketplaceRepository } from './infrastructure/pg-marketplace.repository.js';
import { MarketplaceController } from './presentation/marketplace.controller.js';
import { PublicMarketplaceController } from './presentation/public-marketplace.controller.js';

@Module({
  imports: [LabelsModule],
  controllers: [MarketplaceController, PublicMarketplaceController],
  providers: [
    PgMarketplaceRepository,
    PgExtractionSchemaRepository,
    MarketplaceService,
    PgLabelSetPapersRepository,
    LabelSetMatcherClient,
    LabelSetOffersService,
  ],
  exports: [MarketplaceService, LabelSetOffersService],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class MarketplaceModule {}
