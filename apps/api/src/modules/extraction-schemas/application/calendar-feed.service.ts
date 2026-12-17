// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createHash, randomBytes } from 'node:crypto';

import type { CalendarFeedDto } from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { AuthExtensionHooks } from '../../../shared/infrastructure/auth/auth-extension-hooks.js';
import { InstallationMembershipService } from '../../auth/infrastructure/installation-membership.service.js';
import { deadlinesToIcs } from '../domain/ics.js';
import { PgCalendarFeedRepository } from '../infrastructure/pg-calendar-feed.repository.js';
import { DeadlinesService } from './deadlines.service.js';

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const PAST_DAYS = 90;
const FUTURE_DAYS = 730;

function webOrigin(): string {
  return (process.env['WEB_ORIGIN'] ?? 'http://localhost:5173').replace(/\/$/, '');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isoDay(offsetDays: number, now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function calendarFeedUrl(token: string): string {
  return `${webOrigin()}/api/v1/calendar/${token}.ics`;
}

/**
 * Private calendar subscription (ICS) per person. The link is a bearer secret: only its hash is
 * stored, it is shown once, and creating a new one revokes the old. Every fetch re-checks that
 * the person is not suspended and reads the workspace they belong to now.
 */
@Injectable()
export class CalendarFeedService {
  constructor(
    private readonly feeds: PgCalendarFeedRepository,
    private readonly deadlines: DeadlinesService,
    private readonly membership: InstallationMembershipService,
    private readonly hooks: AuthExtensionHooks
  ) {}

  async status(actorId: string): Promise<CalendarFeedDto> {
    const feed = await this.feeds.find(actorId);
    return {
      url: null,
      createdAt: feed?.createdAt.toISOString() ?? null,
      lastFetchedAt: feed?.lastFetchedAt?.toISOString() ?? null,
    };
  }

  async create(actorId: string): Promise<CalendarFeedDto> {
    const token = randomBytes(32).toString('base64url');
    const createdAt = await this.feeds.replace(actorId, hashToken(token));
    return { url: calendarFeedUrl(token), createdAt: createdAt.toISOString(), lastFetchedAt: null };
  }

  async revoke(actorId: string): Promise<void> {
    await this.feeds.delete(actorId);
  }

  /** ICS text for a token, or null when the token is unknown or its owner may not read anymore. */
  async render(token: string): Promise<string | null> {
    if (!TOKEN.test(token)) return null;
    const owner = await this.feeds.ownerOf(hashToken(token));
    if (!owner) return null;
    const membership = await this.membership.loadForUser(owner);
    if (membership.suspended) return null;
    const scope = await this.hooks.resolveScope(owner);
    const tenantId = scope?.scopeId ?? owner;
    const { items } = await this.deadlines.list(tenantId, isoDay(-PAST_DAYS), isoDay(FUTURE_DAYS));
    return deadlinesToIcs(items, { webOrigin: webOrigin() });
  }
}
