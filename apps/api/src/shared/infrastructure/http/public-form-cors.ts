// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Routes under /v1/public/ accept cross-origin posts from DOCUVATE_PUBLIC_FORM_ORIGINS (no cookies). */
export function isPublicFormPath(url: string | undefined): boolean {
  return typeof url === 'string' && url.startsWith('/v1/public/');
}

/** Comma-separated exact origins such as `https://docuvate.de,https://www.docuvate.de`. */
export function parsePublicFormOrigins(raw: string | undefined): Set<string> {
  const origins = new Set<string>();
  for (const part of (raw ?? '').split(',')) {
    const value = part.trim().replace(/\/+$/, '');
    if (!value) continue;
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      throw new Error(`DOCUVATE_PUBLIC_FORM_ORIGINS: "${value}" is not a URL`);
    }
    if (parsed.origin !== value || !['https:', 'http:'].includes(parsed.protocol)) {
      throw new Error(
        `DOCUVATE_PUBLIC_FORM_ORIGINS: "${value}" must be an origin like https://example.com`
      );
    }
    origins.add(value);
  }
  return origins;
}
