// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/**
 * Cheap structural checks before enqueueing OCR. Rejects `%PDF-` stubs and
 * truncated payloads that would otherwise return HTTP 201 and fail later.
 */
export function isStructurallyValidPdf(buffer: Buffer): boolean {
  if (buffer.length < 64) {
    return false;
  }
  // Readers accept the header anywhere in the first 1024 bytes.
  const head = buffer.subarray(0, 1024).toString('latin1');
  if (!head.includes('%PDF-')) {
    return false;
  }
  // `startxref` and `%%EOF` close the file; a truncated upload loses them. Writers may append a few
  // bytes of padding after %%EOF, so look at the last 16 KiB rather than the exact end.
  const tail = buffer.subarray(Math.max(0, buffer.length - 16 * 1024)).toString('latin1');
  if (!tail.includes('%%EOF') || !tail.includes('startxref')) {
    return false;
  }
  const body = buffer.subarray(0, Math.min(buffer.length, 1024 * 1024)).toString('latin1');
  return /\d+\s+\d+\s+obj/.test(body);
}
