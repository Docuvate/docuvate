// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { EInvoiceDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError } from '../../../shared/domain/errors.js';
import { DOCUMENT_REPOSITORY, type DocumentRepository } from '../../../shared/domain/ports.js';

@Injectable()
export class GetDocumentEInvoiceUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    private readonly documentAuthz: DocumentAuthorizationService
  ) {}

  async execute(id: string, userId: string, subject: AuthorizationSubject): Promise<EInvoiceDto> {
    const doc = await this.documents.findByIdForUser(id, userId);
    if (!doc) throw new NotFoundError('Document');
    await this.documentAuthz.assert(subject, 'document:content:read', doc);
    const invoice = await this.documents.findEInvoiceForUser(id, userId);
    if (!invoice) throw new NotFoundError('E-invoice');
    return invoice;
  }
}
