// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { SftpAuthenticateRateLimiter } from './sftp-authenticate-rate-limiter.js';

describe('SftpAuthenticateRateLimiter', () => {
  it('locks a guessed username without blocking other tenants behind the same peer', () => {
    const limiter = new SftpAuthenticateRateLimiter();
    for (let i = 0; i < 10; i += 1) limiter.assertAllowed(`198.51.100.${String(i)}`, 'scan-victim');
    expect(() => {
      limiter.assertAllowed('198.51.100.99', 'scan-victim');
    }).toThrow(HttpException);
    // Another tenant's scanner keeps working.
    expect(() => {
      limiter.assertAllowed('203.0.113.7', 'scan-other');
    }).not.toThrow();
  });

  it('limits one source address across usernames', () => {
    const limiter = new SftpAuthenticateRateLimiter();
    for (let i = 0; i < 30; i += 1) limiter.assertAllowed('192.0.2.1', `user-${String(i)}`);
    expect(() => {
      limiter.assertAllowed('192.0.2.1', 'user-x');
    }).toThrow(HttpException);
    expect(() => {
      limiter.assertAllowed('192.0.2.2', 'user-x');
    }).not.toThrow();
  });
});
