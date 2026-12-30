// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CheckedEInvoiceDto, EInvoiceDto } from '@docuvate/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError } from '../../../shared/domain/errors.js';
import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  E_INVOICE_VALIDATION_PORT,
  type EInvoiceValidationPort,
  OBJECT_STORAGE,
  type ObjectStorage,
} from '../../../shared/domain/ports.js';
import type { DocumentEntity } from '../domain/document.entity.js';
import { checkEInvoice } from '../domain/e-invoice-check.js';

@Injectable()
export class GetDocumentEInvoiceUseCase {
  private readonly logger = new Logger(GetDocumentEInvoiceUseCase.name);

  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    private readonly documentAuthz: DocumentAuthorizationService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    @Inject(E_INVOICE_VALIDATION_PORT) private readonly rules: EInvoiceValidationPort
  ) {}

  async execute(
    id: string,
    userId: string,
    subject: AuthorizationSubject
  ): Promise<CheckedEInvoiceDto> {
    const doc = await this.documents.findByIdForUser(id, userId);
    if (!doc) throw new NotFoundError('Document');
    await this.documentAuthz.assert(subject, 'document:content:read', doc);
    const invoice = await this.documents.findEInvoiceForUser(id, userId);
    if (!invoice) throw new NotFoundError('E-invoice');
    // Checked on reading, so invoices stored earlier are checked too.
    const validated = await this.withOfficialRules(invoice, doc, userId);
    return { ...validated, check: checkEInvoice(validated) };
  }

  /** Runs the official rules once for an invoice that has no result yet, and keeps it. */
  private async withOfficialRules(
    invoice: EInvoiceDto,
    document: DocumentEntity,
    userId: string
  ): Promise<EInvoiceDto> {
    const known = invoice.validation;
    if (known && known.reason !== 'failed') return invoice;
    try {
      const file = await this.storage.getObject(document.storageKey);
      const validation = await this.rules.validate(file, document.mimeType);
      if (!validation) return invoice;
      // A failure may be passing, so it is tried again the next time.
      if (validation.reason !== 'failed') {
        await this.documents.saveEInvoiceValidation(document.id, userId, validation);
      }
      return { ...invoice, validation };
    } catch (error) {
      // The stated data is worth showing without the result of the rules.
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`E-invoice rules not applied to ${document.id}: ${detail}`);
      return invoice;
    }
  }
}
