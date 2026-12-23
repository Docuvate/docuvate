// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  CalendarFeedDto,
  DeadlineListDto,
  DeadlineReminderSettingsDto,
} from '@docuvate/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import type { FastifyReply } from 'fastify';

import { NotFoundError } from '../../../shared/domain/errors.js';
import { Audited } from '../../../shared/infrastructure/audit/audited.decorator.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import { Public } from '../../../shared/infrastructure/auth/public.decorator.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { CalendarFeedService } from '../application/calendar-feed.service.js';
import { DeadlineRemindersService } from '../application/deadline-reminders.service.js';
import { DeadlinesService } from '../application/deadlines.service.js';

class DeadlineRangeQueryDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to!: string;
}

/** Deadlines: dated values with a date role across all active schemas. */
@ApiDocuvateController('schemas')
@Controller('deadlines')
@UseGuards(AuthGuard)
export class DeadlinesController {
  constructor(private readonly deadlines: DeadlinesService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'listDeadlines',
    summary: 'Due dates, notice deadlines and other dated values with a field role in a range',
  })
  list(
    @Session() session: AuthSession,
    @Query() query: DeadlineRangeQueryDto
  ): Promise<DeadlineListDto> {
    return this.deadlines.list(session.user.id, query.from, query.to);
  }
}

/** The signed-in person's private calendar subscription link. */
@ApiDocuvateController('schemas')
@Controller('calendar-feed')
@UseGuards(AuthGuard)
export class CalendarFeedController {
  constructor(private readonly feeds: CalendarFeedService) {}

  @Get()
  @ApiDocuvateRoute({ operationId: 'getCalendarFeed', summary: 'Whether a calendar link exists' })
  status(@Session() session: AuthSession): Promise<CalendarFeedDto> {
    return this.feeds.status(actorIdOf(session));
  }

  @Post()
  @Audited({ action: 'calendar-feed.create' })
  @ApiDocuvateRoute({
    operationId: 'createCalendarFeed',
    summary: 'Create a calendar link (replaces and revokes the previous one); shown once',
  })
  create(@Session() session: AuthSession): Promise<CalendarFeedDto> {
    return this.feeds.create(actorIdOf(session));
  }

  @Delete()
  @HttpCode(204)
  @Audited({ action: 'calendar-feed.revoke' })
  @ApiDocuvateRoute({ operationId: 'revokeCalendarFeed', summary: 'Revoke the calendar link' })
  async revoke(@Session() session: AuthSession): Promise<void> {
    await this.feeds.revoke(actorIdOf(session));
  }
}

/** Public ICS endpoint for calendar apps; the token in the path is the only credential. */
@ApiDocuvateController('schemas')
@Controller('calendar')
export class CalendarIcsController {
  constructor(private readonly feeds: CalendarFeedService) {}

  @Get(':file')
  @Public()
  @ApiDocuvateRoute({
    operationId: 'getCalendarIcs',
    summary: 'ICS calendar of deadlines for a private subscription link',
  })
  async ics(
    @Param('file') file: string,
    @Res({ passthrough: false }) reply: FastifyReply
  ): Promise<void> {
    const ics = await this.feeds.render(file.replace(/\.ics$/, ''));
    if (ics === null) throw new NotFoundError('Calendar');
    void reply
      .header('Content-Type', 'text/calendar; charset=utf-8')
      .header('Cache-Control', 'private, max-age=300')
      .header('X-Robots-Tag', 'noindex')
      .send(ics);
  }
}

class UpdateDeadlineReminderSettingsRequestDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timeZone?: string;
}

/** The signed-in person's e-mail reminders for deadlines. */
@ApiDocuvateController('schemas')
@Controller('deadline-reminders')
@UseGuards(AuthGuard)
export class DeadlineRemindersController {
  constructor(private readonly reminders: DeadlineRemindersService) {}

  @Get()
  @ApiDocuvateRoute({ operationId: 'getDeadlineReminders', summary: 'E-mail reminder settings' })
  get(@Session() session: AuthSession): Promise<DeadlineReminderSettingsDto> {
    return this.reminders.settings(actorIdOf(session));
  }

  @Put()
  @Audited({ action: 'deadline-reminders.update' })
  @ApiDocuvateRoute({
    operationId: 'updateDeadlineReminders',
    summary: 'Turn e-mail reminders for deadlines on or off, or set the time zone',
  })
  update(
    @Session() session: AuthSession,
    @Body() body: UpdateDeadlineReminderSettingsRequestDto
  ): Promise<DeadlineReminderSettingsDto> {
    return this.reminders.update(actorIdOf(session), body);
  }
}
