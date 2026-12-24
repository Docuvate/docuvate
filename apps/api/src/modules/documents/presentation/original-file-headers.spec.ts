// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { originalFileHeaders } from './original-file-headers.js';

describe('originalFileHeaders', () => {
  it('shows PDFs, images and plain text in the browser', () => {
    for (const mime of ['application/pdf', 'image/png', 'text/plain; charset=utf-8']) {
      expect(originalFileHeaders(mime, 'a b.pdf', false)).toEqual({
        'Content-Type': mime,
        'Content-Disposition': 'inline; filename="a%20b.pdf"',
        'X-Content-Type-Options': 'nosniff',
      });
    }
  });

  it('offers every other type as a download, whatever the file is called', () => {
    for (const mime of ['text/html', 'Text/HTML; charset=utf-8', 'image/svg+xml', 'text/xml', '']) {
      expect(originalFileHeaders(mime, 'invoice.pdf', false)['Content-Disposition']).toBe(
        'attachment; filename="invoice.pdf"'
      );
    }
  });

  it('downloads on request', () => {
    expect(originalFileHeaders('application/pdf', 'a.pdf', true)['Content-Disposition']).toBe(
      'attachment; filename="a.pdf"'
    );
  });
});
