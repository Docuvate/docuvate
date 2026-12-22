// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Global, Module } from '@nestjs/common';

import { FIELD_MODEL_TRIAL_PORT } from '../../shared/domain/ports.js';
import { FieldModelTrialService } from './application/field-model-trial.service.js';
import { RecognizedFieldsModule } from './recognized-fields.module.js';

/** Offers the dry run to extensions (docs/extensions.md); the core has no page for it. */
@Global()
@Module({
  imports: [RecognizedFieldsModule],
  providers: [{ provide: FIELD_MODEL_TRIAL_PORT, useExisting: FieldModelTrialService }],
  exports: [FIELD_MODEL_TRIAL_PORT],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class FieldModelTrialModule {}
