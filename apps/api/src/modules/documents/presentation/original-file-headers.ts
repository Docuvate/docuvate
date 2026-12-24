// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { normalizeMimeType } from '@docuvate/contracts';

/** Types a browser only displays. Every other original is offered as a download. */
const INLINE_MIMES = new Set([
  'application/pdf',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/tiff',
  'image/webp',
  'text/plain',
]);

/** Response headers for an original file, whose content and declared type come from its sender. */
export function originalFileHeaders(
  mimeType: string,
  filename: string,
  download: boolean
): Record<string, string> {
  const inline = !download && INLINE_MIMES.has(normalizeMimeType(mimeType));
  return {
    'Content-Type': mimeType,
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(filename)}"`,
    'X-Content-Type-Options': 'nosniff',
  };
}
