// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { pathForLog, serializeRequestForLog } from './request-log.js';

describe('request log serializer', () => {
  it('drops query strings and fragments', () => {
    expect(pathForLog('/v1/connectors/oauth/callback?code=secret&state=abc')).toBe(
      '/v1/connectors/oauth/callback'
    );
    expect(pathForLog('/x#frag')).toBe('/x');
    expect(pathForLog('/plain')).toBe('/plain');
  });

  it('keeps method, path, host and address only', () => {
    expect(
      serializeRequestForLog({ method: 'GET', url: '/a?token=t', hostname: 'h', ip: '1.2.3.4' })
    ).toEqual({ method: 'GET', url: '/a', hostname: 'h', remoteAddress: '1.2.3.4' });
  });
});
