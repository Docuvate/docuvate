// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Controller, Get, Header } from '@nestjs/common';

import { NotFoundError } from '../../../shared/domain/errors.js';
import { Public } from '../../../shared/infrastructure/auth/public.decorator.js';
import { parsePublicFormOrigins } from '../../../shared/infrastructure/http/public-form-cors.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { MarketplaceService } from '../application/marketplace.service.js';

/**
 * The marketplace for a public website. Only installations that name such a website in
 * DOCUVATE_PUBLIC_FORM_ORIGINS answer; everywhere else the marketplace stays behind the sign-in.
 */
@ApiDocuvateController('settings')
@Controller('public/marketplace')
export class PublicMarketplaceController {
  private readonly enabled =
    parsePublicFormOrigins(process.env['DOCUVATE_PUBLIC_FORM_ORIGINS']).size > 0;

  constructor(private readonly marketplace: MarketplaceService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  @ApiDocuvateRoute({
    operationId: 'getPublicMarketplace',
    summary: 'Marketplace entries for a public website, without adoption counts',
  })
  list() {
    if (!this.enabled) throw new NotFoundError('marketplace.errors.unknownEntry');
    return this.marketplace.listPublic();
  }
}
