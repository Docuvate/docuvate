// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { isStructurallyValidPdf } from './pdf-structure.js';

describe('isStructurallyValidPdf', () => {
  it('rejects magic-only stubs that used to return HTTP 201', () => {
    expect(isStructurallyValidPdf(Buffer.from('%PDF-1.4\nbroken'))).toBe(false);
    expect(isStructurallyValidPdf(Buffer.from('%PDF-'))).toBe(false);
  });

  it('accepts a minimal trailer + object PDF', () => {
    const pdf = Buffer.from(
      `%PDF-1.4
1 0 obj
<< /Type /Catalog >>
endobj
xref
0 0
trailer
<< /Root 1 0 R >>
startxref
9
%%EOF
`,
      'latin1'
    );
    expect(isStructurallyValidPdf(pdf)).toBe(true);
  });

  it('accepts a large PDF whose cross-reference table sits at the end of the file', () => {
    // Regression: startxref was searched only in the first 256 KiB, so normal PDFs above that size
    // (xref at the end, not linearized) were rejected as corrupt with HTTP 422.
    const filler = 'q 0 0 m 1 1 l S Q\n'.repeat(40_000);
    const pdf = Buffer.from(
      `%PDF-1.6\n1 0 obj\n<< /Length ${String(filler.length)} >>\nstream\n${filler}endstream\nendobj\n` +
        `xref\n0 2\n0000000000 65535 f \n0000000009 00000 n \ntrailer\n<< /Size 2 >>\nstartxref\n${String(filler.length + 60)}\n%%EOF\n`,
      'latin1'
    );
    expect(pdf.length).toBeGreaterThan(512 * 1024);
    expect(isStructurallyValidPdf(pdf)).toBe(true);
  });

  it('still rejects a large PDF that was cut off before its trailer', () => {
    const filler = 'q 0 0 m 1 1 l S Q\n'.repeat(40_000);
    const truncated = Buffer.from(`%PDF-1.6\n1 0 obj\n<< >>\nstream\n${filler}`, 'latin1');
    expect(isStructurallyValidPdf(truncated)).toBe(false);
  });
});
