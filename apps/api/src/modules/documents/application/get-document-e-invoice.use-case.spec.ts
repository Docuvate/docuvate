// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { EInvoiceDto, EInvoiceValidationDto } from '@docuvate/contracts';
import { describe, expect, it, vi } from 'vitest';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import type { EInvoiceValidationPort, ObjectStorage } from '../../../shared/domain/ports.js';
import { createDocumentRepositoryStub } from '../../../test-support/document-repository.stub.js';
import { GetDocumentEInvoiceUseCase } from './get-document-e-invoice.use-case.js';

const party = {
  name: null,
  tradingName: null,
  street: [],
  postalCode: null,
  city: null,
  country: null,
  vatId: null,
  taxNumber: null,
  contact: null,
  phone: null,
  email: null,
};
const invoice: EInvoiceDto = {
  syntax: 'cii',
  container: 'xml',
  guideline: null,
  profile: null,
  typeCode: null,
  typeName: null,
  number: 'RE-1',
  issueDate: null,
  dueDate: null,
  deliveryDate: null,
  periodStart: null,
  periodEnd: null,
  currency: 'EUR',
  buyerReference: null,
  orderReference: null,
  contractReference: null,
  projectReference: null,
  precedingInvoices: [],
  notes: [],
  seller: party,
  buyer: party,
  payee: null,
  payment: {
    means: null,
    iban: null,
    bic: null,
    accountName: null,
    reference: null,
    mandateReference: null,
    terms: null,
    cashDiscounts: [],
  },
  lines: [],
  adjustments: [],
  taxes: [],
  totals: {
    linesNet: null,
    net: null,
    vat: null,
    gross: null,
    prepaid: null,
    rounding: null,
    due: null,
  },
  attachments: [],
};
const valid: EInvoiceValidationDto = {
  status: 'valid',
  reason: null,
  ruleSets: ['XML-Schema'],
  errors: 0,
  warnings: 0,
  findings: [],
};

function setup(stored: EInvoiceDto, answer: () => Promise<EInvoiceValidationDto | null>) {
  const save = vi.fn();
  const validate = vi.fn(answer);
  const rules: EInvoiceValidationPort = { validate };
  const storage: ObjectStorage = {
    putObject: vi.fn(),
    getObject: vi.fn().mockResolvedValue(Buffer.from('<x/>')),
    deleteObject: vi.fn(),
  };
  const documents = createDocumentRepositoryStub({
    findByIdForUser: vi.fn().mockResolvedValue({
      id: 'doc-1',
      userId: 'user-1',
      tags: [],
      storageKey: 'key',
      mimeType: 'application/xml',
    }),
    findEInvoiceForUser: vi.fn().mockResolvedValue(stored),
    saveEInvoiceValidation: save,
  });
  const useCase = new GetDocumentEInvoiceUseCase(
    documents,
    new DocumentAuthorizationService({ authorize: () => Promise.resolve('allow') }),
    storage,
    rules
  );
  const subject: AuthorizationSubject = {
    kind: 'user',
    id: 'user-1',
    tenantId: 'tenant-1',
    roles: [],
    claims: [],
  };
  const read = () => useCase.execute('doc-1', 'user-1', subject);
  return { read, save, validate };
}

describe('GetDocumentEInvoiceUseCase', () => {
  it('applies the official rules to an invoice stored without a result, once', async () => {
    const { read, save } = setup(invoice, () => Promise.resolve(valid));
    await expect(read()).resolves.toMatchObject({ validation: valid });
    expect(save).toHaveBeenCalledWith('doc-1', 'user-1', valid);
  });

  it('keeps a stored result', async () => {
    const { read, validate } = setup({ ...invoice, validation: valid }, () =>
      Promise.resolve(null)
    );
    await read();
    expect(validate).not.toHaveBeenCalled();
  });

  it('shows the invoice when the rules cannot run, and stores nothing', async () => {
    const { read, save } = setup(invoice, () => Promise.reject(new Error('worker down')));
    await expect(read()).resolves.toMatchObject({ number: 'RE-1' });
    expect(save).not.toHaveBeenCalled();
  });

  it('does not store a failed run', async () => {
    const failed: EInvoiceValidationDto = { ...valid, status: 'notChecked', reason: 'failed' };
    const { read, save } = setup(invoice, () => Promise.resolve(failed));
    await expect(read()).resolves.toMatchObject({ validation: failed });
    expect(save).not.toHaveBeenCalled();
  });
});
