// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { EInvoiceValidationDto } from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import type { EInvoiceValidationPort } from '../../../shared/domain/ports.js';
import { isRecord } from '../../../shared/domain/row-parse.js';
import { workerApiUrl } from '../../../shared/infrastructure/worker/worker-api-path.js';
import { fetchWorkerJson } from '../../../shared/infrastructure/worker/worker-fetch.js';

/** The worker gives a rule run 60 s; this leaves room for a queue of one before it. */
const TIMEOUT_MS = 130_000;

function isValidation(value: unknown): value is EInvoiceValidationDto {
  return (
    isRecord(value) &&
    typeof value.status === 'string' &&
    Array.isArray(value.findings) &&
    Array.isArray(value.ruleSets)
  );
}

@Injectable()
export class HttpEInvoiceValidationAdapter implements EInvoiceValidationPort {
  async validate(content: Buffer, mimeType: string): Promise<EInvoiceValidationDto | null> {
    const workerUrl = process.env['WORKER_URL'] ?? 'http://localhost:8000';
    const answer = await fetchWorkerJson(
      workerApiUrl(workerUrl, '/e-invoice/validate'),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Worker-Secret': process.env['WORKER_SECRET'] ?? 'worker-shared-secret',
        },
        body: JSON.stringify({ mime_type: mimeType, content_base64: content.toString('base64') }),
      },
      TIMEOUT_MS
    );
    const validation = isRecord(answer) ? answer.validation : null;
    return isValidation(validation) ? validation : null;
  }
}
