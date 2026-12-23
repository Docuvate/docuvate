// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { PgExtractionSchemaRepository } from '../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { MarketplaceService } from './application/marketplace.service.js';
import { PgMarketplaceRepository } from './infrastructure/pg-marketplace.repository.js';
import { MarketplaceController } from './presentation/marketplace.controller.js';
import { PublicMarketplaceController } from './presentation/public-marketplace.controller.js';

@Module({
  controllers: [MarketplaceController, PublicMarketplaceController],
  providers: [PgMarketplaceRepository, PgExtractionSchemaRepository, MarketplaceService],
  exports: [MarketplaceService],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class MarketplaceModule {}
