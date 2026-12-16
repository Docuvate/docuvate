// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { isPublicFormPath, parsePublicFormOrigins } from './public-form-cors.js';

describe('public form CORS', () => {
  it('matches only /v1/public/ routes', () => {
    expect(isPublicFormPath('/v1/public/waitlist')).toBe(true);
    expect(isPublicFormPath('/v1/documents')).toBe(false);
    expect(isPublicFormPath('/v1/publication')).toBe(false);
    expect(isPublicFormPath(undefined)).toBe(false);
  });

  it('parses exact origins and rejects paths', () => {
    expect([...parsePublicFormOrigins(' https://docuvate.de/, https://www.docuvate.de ')]).toEqual([
      'https://docuvate.de',
      'https://www.docuvate.de',
    ]);
    expect(parsePublicFormOrigins(undefined).size).toBe(0);
    expect(() => parsePublicFormOrigins('https://docuvate.de/form')).toThrow();
    expect(() => parsePublicFormOrigins('docuvate.de')).toThrow();
  });
});
