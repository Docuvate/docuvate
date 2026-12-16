// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 60_000;
const MAX_PER_CLIENT = 30;
const MAX_PER_USERNAME = 10;
const MAX_BUCKETS = 50_000;

/**
 * Limits SFTP password checks per scanner client IP and per username. The caller is the
 * sftp-ingest service, so the HTTP peer address is the same for every tenant; keying on it would
 * let one tenant's failed logins block every other tenant's scanners.
 */
@Injectable()
export class SftpAuthenticateRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  assertAllowed(clientIp: string, username: string): void {
    const now = Date.now();
    if (this.buckets.size > MAX_BUCKETS) {
      for (const [key, bucket] of this.buckets) if (now >= bucket.resetAt) this.buckets.delete(key);
    }
    this.take(`ip:${clientIp.trim() || 'unknown'}`, MAX_PER_CLIENT, now);
    this.take(`user:${username.trim().toLowerCase()}`, MAX_PER_USERNAME, now);
  }

  private take(key: string, max: number, now: number): void {
    const existing = this.buckets.get(key);
    if (!existing || now >= existing.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
      return;
    }
    if (existing.count >= max) {
      throw new HttpException('Too many authentication attempts', HttpStatus.TOO_MANY_REQUESTS);
    }
    existing.count += 1;
  }
}
