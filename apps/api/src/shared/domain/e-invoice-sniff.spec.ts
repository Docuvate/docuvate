// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { isEInvoiceXml } from './e-invoice-sniff.js';
import { resolveAllowedUploadMime } from './upload-mime-resolve.js';

const fixture = (name: string) =>
  readFileSync(join(__dirname, '../../../../worker/tests/fixtures/e_invoice', name));
const UBL_ROOT = '<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2">';

describe('isEInvoiceXml', () => {
  it.each(['cii.xml', 'ubl.xml'])('knows %s by its root element', (name) => {
    expect(isEInvoiceXml(fixture(name))).toBe(true);
  });

  it('reads past a byte order mark, also in UTF-16', () => {
    expect(isEInvoiceXml(Buffer.from('\ufeff' + UBL_ROOT, 'utf8'))).toBe(true);
    expect(isEInvoiceXml(Buffer.from('\ufeff' + UBL_ROOT, 'utf16le'))).toBe(true);
  });

  it.each([
    '',
    '<Invoice>',
    '<rss version="2.0"><channel/></rss>',
    `<html><body>${UBL_ROOT}</body></html>`,
    `<!-- ${UBL_ROOT} --><feedback/>`,
    `<!-- ${UBL_ROOT}`,
    `<!DOCTYPE a>${UBL_ROOT}`,
    `<constructor a="1">`,
  ])('is false for %j', (xml) => {
    expect(isEInvoiceXml(Buffer.from(xml))).toBe(false);
  });
});

describe('XML uploads', () => {
  it.each(['text/xml', 'text/plain', 'application/octet-stream', ''])(
    'accepts an e-invoice declared as %j',
    (declared) => {
      expect(resolveAllowedUploadMime('rechnung.xml', declared, fixture('ubl.xml'))).toBe(
        'application/xml'
      );
    }
  );

  it.each(['text/xml', 'application/xml', 'application/octet-stream'])(
    'refuses other XML declared as %j',
    (declared) => {
      expect(resolveAllowedUploadMime('report.xml', declared, Buffer.from('<feedback/>'))).toBe(
        null
      );
    }
  );
});
