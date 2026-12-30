// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AGENT_LIMITS,
  AGENT_RIGHTS,
  AGENT_SCOPES,
  type AgentDto,
  type AgentJobDto,
  type AgentRights,
  type AgentScope,
  AUTOMATION_LIMITS,
  type AutomationDefinition,
  type AutomationDto,
  type AutomationReferences,
  type AutomationRunDto,
  type OpenTaskDto,
} from '@docuvate/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { ForbiddenError } from '../../../shared/domain/errors.js';
import { Audited } from '../../../shared/infrastructure/audit/audited.decorator.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  isTokenSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { AgentsService } from '../application/agents.service.js';
import { AutomationsService } from '../application/automations.service.js';

class AutomationOriginDto {
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9_-]{1,40}$/)
  id!: string;

  @IsInt()
  @Min(1)
  version!: number;
}

class SaveAutomationRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(AUTOMATION_LIMITS.nameMax)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  /** Checked in detail by parseAutomationDefinition. */
  @IsOptional()
  @IsObject()
  definition?: AutomationDefinition;

  @IsOptional()
  @ValidateNested()
  @Type(() => AutomationOriginDto)
  catalog?: AutomationOriginDto;
}

class AnswerTaskRequestDto {
  @IsInt()
  @Min(0)
  answer!: number;

  /** The reason, for answers that need one. */
  @IsOptional()
  @IsString()
  @MaxLength(AUTOMATION_LIMITS.textMax)
  note?: string;
}

class TasksQueryDto {
  @IsOptional()
  @IsIn(['de', 'en'])
  locale?: 'de' | 'en';
}

class CreateAgentRequestDto {
  @IsString()
  @MaxLength(AGENT_LIMITS.nameMax)
  name!: string;
}

class SaveAgentRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(AGENT_LIMITS.nameMax)
  name?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsIn(AGENT_RIGHTS)
  rights?: AgentRights;

  @IsOptional()
  @IsIn(AGENT_SCOPES)
  scope?: AgentScope;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  folderId?: string | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  labelId?: string | null;
}

class OrderAgentRequestDto {
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  documentId?: string | null;

  @IsString()
  @MaxLength(AGENT_LIMITS.orderMax)
  order!: string;
}

class DecideAgentJobRequestDto {
  @IsBoolean()
  accept!: boolean;
}

/** Rules and agents are changed by a signed-in person only, never with a key. */
function assertInteractive(session: AuthSession): void {
  if (isTokenSession(session)) throw new ForbiddenError('accessTokens.errors.signInRequired');
}

@ApiDocuvateController('automations')
@Controller('automations')
@UseGuards(AuthGuard)
export class AutomationsController {
  constructor(private readonly automations: AutomationsService) {}

  @Get()
  @ApiDocuvateRoute({
    operationId: 'listAutomations',
    summary: 'Automations and everything they can refer to',
  })
  list(
    @Session() session: AuthSession
  ): Promise<{ items: AutomationDto[]; references: AutomationReferences }> {
    return this.automations.list(session.user.id);
  }

  @Post()
  @Audited({ action: 'automation.create' })
  @ApiDocuvateRoute({ operationId: 'createAutomation', summary: 'Create an automation' })
  create(
    @Session() session: AuthSession,
    @Body() body: SaveAutomationRequestDto
  ): Promise<AutomationDto> {
    assertInteractive(session);
    return this.automations.create(session.user.id, actorIdOf(session), body);
  }

  @Get('tasks')
  @ApiDocuvateRoute({
    operationId: 'listOpenTasks',
    summary: 'Open questions of automations and agent results waiting for approval',
  })
  tasks(@Session() session: AuthSession, @Query() query: TasksQueryDto): Promise<OpenTaskDto[]> {
    return this.automations.tasks(session.user.id, actorIdOf(session), query.locale ?? 'de');
  }

  @Post('tasks/:runId/answer')
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'answerTask', summary: 'Answer the question of an automation' })
  answer(
    @Session() session: AuthSession,
    @Param('runId', ParseUUIDPipe) runId: string,
    @Body() body: AnswerTaskRequestDto
  ): Promise<void> {
    assertInteractive(session);
    return this.automations.answer(
      session.user.id,
      actorIdOf(session),
      runId,
      body.answer,
      body.note ?? null
    );
  }

  @Patch(':id')
  @Audited({ action: 'automation.update', targetType: 'automation' })
  @ApiDocuvateRoute({
    operationId: 'updateAutomation',
    summary: 'Change an automation or switch it on or off',
  })
  update(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SaveAutomationRequestDto
  ): Promise<AutomationDto> {
    assertInteractive(session);
    return this.automations.update(session.user.id, actorIdOf(session), id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Audited({ action: 'automation.delete', targetType: 'automation' })
  @ApiDocuvateRoute({ operationId: 'deleteAutomation', summary: 'Delete an automation' })
  remove(@Session() session: AuthSession, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    assertInteractive(session);
    return this.automations.delete(session.user.id, id);
  }

  @Get(':id/runs')
  @ApiDocuvateRoute({ operationId: 'listAutomationRuns', summary: 'What an automation has done' })
  runs(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<AutomationRunDto[]> {
    return this.automations.runs(session.user.id, id);
  }

  @Post(':id/run')
  @ApiDocuvateRoute({
    operationId: 'runAutomation',
    summary: 'Apply an automation to documents that were already there',
  })
  run(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<{ started: number }> {
    assertInteractive(session);
    return this.automations.runNow(session.user.id, id);
  }
}

@ApiDocuvateController('agents')
@Controller('agents')
@UseGuards(AuthGuard)
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  @Get()
  @ApiDocuvateRoute({ operationId: 'listAgents', summary: 'Connected agents' })
  list(@Session() session: AuthSession): Promise<AgentDto[]> {
    return this.agents.list(session.user.id);
  }

  @Post()
  @Audited({ action: 'agent.create' })
  @ApiDocuvateRoute({
    operationId: 'createAgent',
    summary: 'Connect an agent',
    description: 'Returns the key of the agent once. It works on the MCP endpoint only.',
  })
  create(
    @Session() session: AuthSession,
    @Body() body: CreateAgentRequestDto
  ): Promise<{ agent: AgentDto; token: string }> {
    assertInteractive(session);
    return this.agents.create(session.user.id, actorIdOf(session), body.name);
  }

  @Post('jobs/:jobId/decision')
  @ApiDocuvateRoute({
    operationId: 'decideAgentJob',
    summary: 'Accept or reject the result of an agent',
  })
  decide(
    @Session() session: AuthSession,
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Body() body: DecideAgentJobRequestDto
  ): Promise<AgentJobDto> {
    assertInteractive(session);
    return this.agents.decide(session.user.id, jobId, body.accept);
  }

  @Patch(':id')
  @Audited({ action: 'agent.update', targetType: 'agent' })
  @ApiDocuvateRoute({ operationId: 'updateAgent', summary: 'Change rights or access of an agent' })
  update(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SaveAgentRequestDto
  ): Promise<AgentDto> {
    assertInteractive(session);
    return this.agents.update(session.user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @Audited({ action: 'agent.delete', targetType: 'agent' })
  @ApiDocuvateRoute({ operationId: 'deleteAgent', summary: 'Remove an agent and its key' })
  remove(@Session() session: AuthSession, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    assertInteractive(session);
    return this.agents.delete(session.user.id, id);
  }

  @Get(':id/jobs')
  @ApiDocuvateRoute({ operationId: 'listAgentJobs', summary: 'Orders of an agent' })
  jobs(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<AgentJobDto[]> {
    return this.agents.jobs(session.user.id, id);
  }

  @Post(':id/jobs')
  @ApiDocuvateRoute({ operationId: 'orderAgent', summary: 'Give an agent an order' })
  order(
    @Session() session: AuthSession,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: OrderAgentRequestDto
  ): Promise<AgentJobDto> {
    assertInteractive(session);
    return this.agents.order(session.user.id, id, body);
  }
}
