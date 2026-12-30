// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CheckedEInvoiceDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError } from '../../../shared/domain/errors.js';
import { DOCUMENT_REPOSITORY, type DocumentRepository } from '../../../shared/domain/ports.js';
import { checkEInvoice } from '../domain/e-invoice-check.js';

@Injectable()
export class GetDocumentEInvoiceUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    private readonly documentAuthz: DocumentAuthorizationService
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
    return { ...invoice, check: checkEInvoice(invoice) };
  }
}
