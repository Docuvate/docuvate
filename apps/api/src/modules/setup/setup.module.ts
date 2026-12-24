// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { LabelsModule } from '../labels/labels.module.js';
import { SetupService } from './application/setup.service.js';
import { PgSetupRepository } from './infrastructure/pg-setup.repository.js';
import { SetupController } from './presentation/setup.controller.js';

@Module({
  imports: [LabelsModule],
  controllers: [SetupController],
  providers: [PgSetupRepository, SetupService],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class SetupModule {}
