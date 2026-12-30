// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DeadlineReminderSettingsDto,
  UpdateDeadlineReminderSettingsRequest,
} from '@docuvate/contracts';
import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';

import { ValidationError } from '../../../shared/domain/errors.js';
import {
  createTransactionalMailer,
  type TransactionalMailer,
} from '../../auth/infrastructure/mail/transactional-mailer.js';
import { reminderMail, remindersDue } from '../domain/reminder-mail.js';
import { PgDeadlineReminderRepository } from '../infrastructure/pg-deadline-reminder.repository.js';
import { DeadlinesService } from './deadlines.service.js';
import { PersonScopeResolver } from './person-scope.js';

const HOUR_MS = 60 * 60 * 1000;
const DEFAULT_TIME_ZONE = 'Europe/Berlin';
const SEND_FROM_HOUR = 7;
const LOOKAHEAD_DAYS = 31;

/** Calendar date and hour in a time zone. */
export function localDayAndHour(
  now: Date,
  timeZone = DEFAULT_TIME_ZONE
): { day: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { day: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

function isTimeZone(name: string): boolean {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: name }).resolvedOptions().timeZone !== '';
  } catch {
    return false;
  }
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function webOrigin(): string {
  return (process.env['WEB_ORIGIN'] ?? 'http://localhost:5173').replace(/\/$/, '');
}

/**
 * Opt-in e-mail digest of deadlines whose reminder day has come (DEADLINE_REMIND_DAYS per role).
 * Runs hourly and sends from 7:00 in the person's time zone; each deadline is mailed once per person and date,
 * claimed in the database first so several API replicas never send twice. A failed mail releases
 * its claims for the next run. DOCUVATE_DEADLINE_REMINDERS=off disables the job.
 */
@Injectable()
export class DeadlineRemindersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DeadlineRemindersService.name);
  private readonly mailer: TransactionalMailer = createTransactionalMailer();
  private timer: NodeJS.Timeout | undefined;
  private running = false;

  constructor(
    private readonly reminders: PgDeadlineReminderRepository,
    private readonly deadlines: DeadlinesService,
    private readonly people: PersonScopeResolver
  ) {}

  onModuleInit(): void {
    if (process.env['DOCUVATE_DEADLINE_REMINDERS'] === 'off') return;
    this.timer = setInterval(() => {
      void this.runOnce(new Date());
    }, HOUR_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async settings(personId: string): Promise<DeadlineReminderSettingsDto> {
    const s = await this.reminders.settings(personId);
    return {
      enabled: s.enabled,
      mailConfigured: this.mailer.configured,
      email: s.email,
      timeZone: s.timeZone ?? DEFAULT_TIME_ZONE,
    };
  }

  async update(
    personId: string,
    patch: UpdateDeadlineReminderSettingsRequest
  ): Promise<DeadlineReminderSettingsDto> {
    if (patch.timeZone !== undefined && !isTimeZone(patch.timeZone)) {
      throw new ValidationError('Diese Zeitzone gibt es nicht');
    }
    const s = await this.reminders.settings(personId);
    await this.reminders.save(personId, {
      enabled: (patch.enabled ?? s.enabled) && this.mailer.configured,
      timeZone: patch.timeZone ?? s.timeZone,
    });
    return this.settings(personId);
  }

  /** One pass over everyone who opted in; returns how many mails went out. */
  async runOnce(now: Date, mailer: TransactionalMailer = this.mailer): Promise<number> {
    if (this.running || !mailer.configured) return 0;
    this.running = true;
    let sent = 0;
    try {
      for (const person of await this.reminders.recipients()) {
        const { day, hour } = localDayAndHour(now, person.timeZone ?? DEFAULT_TIME_ZONE);
        if (hour < SEND_FROM_HOUR) continue;
        try {
          if (await this.remindPerson(person, day, mailer)) sent++;
        } catch (error) {
          this.logger.warn(`deadline reminder for ${person.userId} failed: ${String(error)}`);
        }
      }
    } finally {
      this.running = false;
    }
    return sent;
  }

  private async remindPerson(
    person: { userId: string; email: string },
    today: string,
    mailer: TransactionalMailer
  ): Promise<boolean> {
    const items = await this.people.runAs(
      person.userId,
      { writes: false },
      async (tenantId) =>
        (await this.deadlines.list(tenantId, today, addDays(today, LOOKAHEAD_DAYS))).items
    );
    if (!items) return false;
    const due = remindersDue(items, today);
    const claimed = await this.reminders.claim(
      person.userId,
      due.map((d) => ({ documentId: d.documentId, fieldKey: d.fieldKey, date: d.date }))
    );
    if (claimed.length === 0) return false;
    const mine = due.filter((d) =>
      claimed.some(
        (c) => c.documentId === d.documentId && c.fieldKey === d.fieldKey && c.date === d.date
      )
    );
    const mail = reminderMail(mine, { today, webOrigin: webOrigin() });
    try {
      await mailer.send({ to: person.email, subject: mail.subject, text: mail.text });
      return true;
    } catch (error) {
      await this.reminders.release(person.userId, claimed);
      throw error;
    }
  }
}
