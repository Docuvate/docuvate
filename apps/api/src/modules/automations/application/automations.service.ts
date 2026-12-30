// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  AUTOMATION_ICONS,
  AUTOMATION_LIMITS,
  AUTOMATION_TEMPLATES,
  automationApplies,
  type AutomationDefinition,
  type AutomationDocumentFacts,
  type AutomationDto,
  type AutomationOrigin,
  automationProblem,
  type AutomationReferences,
  type AutomationRunDto,
  automationText,
  EMPTY_AUTOMATION,
  fillAutomationText,
  isAutomationExtensionId,
  type OpenTaskDto,
  type SaveAutomationRequest,
} from '@docuvate/contracts';
import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  FOLDER_REPOSITORY,
  type FolderRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { AutomationExtensionHooks } from '../../../shared/infrastructure/extensions/automation-extension-hooks.js';
import { runWithTenant } from '../../../shared/infrastructure/tenant-context.js';
import { ListConnectorSinksUseCase } from '../../connectors/application/connector.use-cases.js';
import { localDayAndHour } from '../../extraction-schemas/application/deadline-reminders.service.js';
import { DocumentFactsService } from '../../extraction-schemas/application/document-facts.service.js';
import { PersonScopeResolver } from '../../extraction-schemas/application/person-scope.js';
import { activeDefinition } from '../../extraction-schemas/domain/extraction-schema.js';
import { PgExtractionSchemaRepository } from '../../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { parseAutomationDefinition } from '../domain/automation-definition.js';
import {
  type AutomationRecord,
  PgAutomationRepository,
} from '../infrastructure/pg-automation.repository.js';
import { AgentsService } from './agents.service.js';
import { AutomationActionsService } from './automation-actions.service.js';

const POLL_MS = Number(process.env['DOCUVATE_AUTOMATIONS_INTERVAL_MS'] ?? '15000');
const BATCH = 500;

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs automations. The state in the database decides what is due, not a message that could get
 * lost: a document that is analysed, fits, and has no run yet gets one. The run row is claimed
 * before anything happens, so several API replicas never act twice.
 * DOCUVATE_AUTOMATIONS=off disables the job.
 */
@Injectable()
export class AutomationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutomationsService.name);
  private readonly seen = new Map<string, string>();
  private timer: NodeJS.Timeout | undefined;
  private busy = false;

  constructor(
    private readonly automations: PgAutomationRepository,
    private readonly actions: AutomationActionsService,
    private readonly agents: AgentsService,
    private readonly facts: DocumentFactsService,
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly sinks: ListConnectorSinksUseCase,
    @Inject(FOLDER_REPOSITORY) private readonly folders: FolderRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    private readonly extension: AutomationExtensionHooks,
    private readonly people: PersonScopeResolver
  ) {}

  onModuleInit(): void {
    if (process.env['DOCUVATE_AUTOMATIONS'] === 'off') return;
    this.timer = setInterval(() => {
      void this.runOnce(new Date());
    }, POLL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  /* ---------- editing ---------- */

  async references(userId: string): Promise<AutomationReferences> {
    const [schemas, folders, labels, connectors, agents] = await Promise.all([
      this.schemas.list(userId),
      this.folders.listForUser(userId),
      this.taxonomy.listTags(userId),
      this.sinks.execute(userId),
      this.agents.list(userId),
    ]);
    return {
      schemas: schemas.flatMap((s) => {
        const active = activeDefinition(s);
        return active
          ? [
              {
                id: s.id,
                name: s.name,
                fields: active.fields.map((f) => ({
                  key: f.key,
                  label: f.label,
                  type: f.fieldType,
                })),
              },
            ]
          : [];
      }),
      folders: folders.map((f) => ({ id: f.id, name: f.name })),
      labels: labels.filter((t) => !t.isInbox).map((t) => ({ id: t.id, name: t.name })),
      connectors,
      agents: agents.map((a) => ({ id: a.id, name: a.name, enabled: a.enabled })),
      ...(this.extension.events.length > 0 || this.extension.actions.length > 0
        ? {
            extension: {
              events: this.extension.events.map((e) => ({ id: e.id, name: e.name })),
              actions: await Promise.all(
                this.extension.actions.map(async (a) => ({
                  id: a.id,
                  name: a.name,
                  valueType: a.valueType,
                  ...(a.fields ? { fields: await a.fields(userId) } : {}),
                }))
              ),
            },
          }
        : {}),
    };
  }

  async list(
    userId: string
  ): Promise<{ items: AutomationDto[]; references: AutomationReferences }> {
    const [records, references] = await Promise.all([
      this.automations.list(userId),
      this.references(userId),
    ]);
    return { items: records.map((r) => this.toDto(r, references)), references };
  }

  async create(
    userId: string,
    actorId: string,
    body: SaveAutomationRequest
  ): Promise<AutomationDto> {
    if ((await this.automations.list(userId)).length >= AUTOMATION_LIMITS.perOwner) {
      throw new ConflictError('Zu viele Automationen');
    }
    const id = await this.automations.create({
      userId,
      createdBy: actorId,
      name: this.name(body.name ?? 'Neue Automation'),
      icon: this.icon(body.icon),
      definition: parseAutomationDefinition(body.definition ?? EMPTY_AUTOMATION),
      catalog: this.origin(body.catalog),
    });
    return body.enabled
      ? this.update(userId, actorId, id, { enabled: true })
      : this.get(userId, id);
  }

  async update(
    userId: string,
    actorId: string,
    id: string,
    body: SaveAutomationRequest
  ): Promise<AutomationDto> {
    const before = await this.require(userId, id);
    const definition =
      body.definition === undefined ? undefined : parseAutomationDefinition(body.definition);
    const enabled = body.enabled ?? before.enabled;
    if (enabled) {
      const problem = automationProblem(
        definition ?? before.definition,
        await this.references(userId)
      );
      if (problem) throw new ValidationError(problem);
    }
    if (enabled && !before.enabled) await this.skipExisting(before, definition);
    await this.automations.update(userId, id, {
      name: body.name === undefined ? undefined : this.name(body.name),
      icon: body.icon === undefined ? undefined : this.icon(body.icon),
      enabled: body.enabled,
      definition,
      catalog: this.origin(body.catalog),
      // Otherwise editing a colleague's automation would borrow the colleague's rights.
      runsAs: definition || (enabled && !before.enabled) ? actorId : undefined,
    });
    this.seen.delete(userId);
    return this.get(userId, id);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.automations.delete(userId, id))) throw new NotFoundError('Automation');
  }

  async runs(userId: string, id: string): Promise<AutomationRunDto[]> {
    await this.require(userId, id);
    return this.automations.runs(userId, { automationId: id });
  }

  /** Applies the automation to documents that were already there. */
  async runNow(userId: string, id: string): Promise<{ started: number }> {
    const automation = await this.require(userId, id);
    if (!automation.enabled) throw new ValidationError('Bitte die Automation erst einschalten');
    await this.automations.reopen(id);
    return { started: await this.processAsAuthors(userId, [automation], new Date()) };
  }

  /* ---------- tasks for a person ---------- */

  async tasks(userId: string, actorId: string, locale: string): Promise<OpenTaskDto[]> {
    const [waiting, reviews, ...others] = await Promise.all([
      this.automations.runs(userId, { waiting: true }, 200),
      this.agents.reviews(userId),
      ...this.extension.tasks.map((t) => t.list(userId, actorId, locale)),
    ]);
    const out: OpenTaskDto[] = others.flat();
    if (waiting.length > 0) {
      const [records, refs] = await Promise.all([
        this.automations.list(userId),
        this.references(userId),
      ]);
      for (const run of waiting) {
        const automation = records.find((a) => a.id === run.automationId);
        const document = automation ? await this.facts.one(userId, run.documentId) : null;
        if (!automation || !document) continue;
        const { question } = automation.definition;
        out.push({
          id: run.id,
          kind: 'automation',
          sourceId: automation.id,
          sourceName: automation.name,
          documentId: run.documentId,
          documentTitle: run.documentTitle,
          // The question was removed after it had been asked: it can still be closed.
          text: question
            ? fillAutomationText(
                automationText(question.text, locale),
                automation.definition,
                document,
                refs
              )
            : 'Diese Frage gibt es in der Automation nicht mehr.',
          result: null,
          answers: question
            ? question.answers.map((a) => ({
                label: automationText(a.label, locale),
                action: a.id,
              }))
            : [{ label: 'Schließen', action: 'none' }],
          createdAt: run.createdAt,
        });
      }
    }
    if (reviews.length > 0) {
      const names = new Map((await this.agents.list(userId)).map((a) => [a.id, a.name]));
      for (const job of reviews) {
        out.push({
          id: job.id,
          kind: 'agent',
          sourceId: job.agentId,
          sourceName: names.get(job.agentId) ?? 'Agent',
          documentId: job.documentId,
          documentTitle: job.documentTitle,
          text: job.order,
          result: job.result,
          answers: [],
          createdAt: job.createdAt,
        });
      }
    }
    return out;
  }

  async answer(
    userId: string,
    actorId: string,
    runId: string,
    index: number,
    note: string | null
  ): Promise<void> {
    const run = (await this.automations.runs(userId, { runId })).at(0);
    if (!run) {
      for (const tasks of this.extension.tasks) {
        const input = { userId, actorId, taskId: runId, answer: index, note };
        if (await tasks.answer(input)) {
          this.seen.delete(userId);
          return;
        }
      }
      throw new NotFoundError('Aufgabe');
    }
    const automation = await this.require(userId, run.automationId);
    const document = await this.facts.one(userId, run.documentId);
    if (!document) throw new NotFoundError('Document');
    const answer = automation.definition.question?.answers.at(index);
    if (automation.definition.question && (index < 0 || !answer)) {
      throw new ValidationError('Diese Antwort gibt es nicht');
    }
    if (!(await this.automations.take(runId))) {
      throw new ConflictError('Diese Aufgabe ist schon erledigt');
    }
    try {
      const step = answer
        ? await this.actions.run(answer, {
            automation,
            definition: automation.definition,
            document,
            refs: await this.references(userId),
          })
        : 'Geschlossen';
      const label = answer ? `„${automationText(answer.label, 'de')}“: ` : '';
      await this.automations.finish(runId, 'answered', [...run.steps, label + step]);
      this.seen.delete(userId);
    } catch (error: unknown) {
      // The question stays open, so the person can choose again.
      await this.automations.finish(runId, 'waiting', run.steps);
      throw error;
    }
  }

  /* ---------- running ---------- */

  /** One pass over everyone with an automation that is switched on. */
  async runOnce(now: Date): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.automations.failInterrupted();
      for (const owner of await this.automations.activeOwners()) {
        try {
          await runWithTenant(owner, async () => {
            const automations = (await this.automations.list(owner)).filter((a) => a.enabled);
            // Nothing changed and it is the same day: nothing can be due.
            const state = [
              await this.facts.fingerprint(owner),
              localDayAndHour(now).day,
              ...automations.map((a) => a.id + a.updatedAt),
            ].join('|');
            if (this.seen.get(owner) === state) return;
            await this.processAsAuthors(owner, automations, now);
            this.seen.set(owner, state);
          });
        } catch (error: unknown) {
          this.logger.warn(`automations for ${owner} failed: ${describe(error)}`);
        }
      }
    } catch (error: unknown) {
      this.logger.warn(`automation pass failed: ${describe(error)}`);
    } finally {
      this.busy = false;
    }
  }

  /**
   * Every automation reaches only what the person behind it may see and change. Someone who left the
   * workspace has no rights there any more: their automations wait until a colleague takes them over.
   */
  private async processAsAuthors(
    owner: string,
    automations: readonly AutomationRecord[],
    now: Date
  ): Promise<number> {
    let started = 0;
    for (const person of new Set(automations.map((a) => a.runsAs))) {
      const theirs = automations.filter((a) => a.runsAs === person);
      started +=
        (await this.people.runAs(person, { writes: true }, async (scopeId) =>
          scopeId === owner ? this.process(owner, theirs, now) : 0
        )) ?? 0;
    }
    return started;
  }

  private async process(
    userId: string,
    automations: readonly AutomationRecord[],
    now: Date
  ): Promise<number> {
    if (automations.length === 0) return 0;
    const refs = await this.references(userId);
    const today = localDayAndHour(now).day;
    const ready = automations.filter((a) => !automationProblem(a.definition, refs));
    if (ready.length === 0) return 0;
    let started = 0;
    for await (const documents of this.unhandled(userId, ready)) {
      const gone = new Set<string>();
      for (const automation of ready) {
        for (const document of documents) {
          if (gone.has(document.id)) continue;
          if (!automationApplies(automation.definition, document, today)) continue;
          const runId = await this.automations.claim(automation.id, document.id);
          if (!runId) continue;
          started++;
          if (await this.execute(runId, automation, document, refs)) gone.add(document.id);
        }
      }
    }
    return started;
  }

  /** Everything these automations have not handled yet, in batches. */
  private async *unhandled(
    userId: string,
    automations: readonly AutomationRecord[]
  ): AsyncGenerator<AutomationDocumentFacts[]> {
    const ids = automations.map((a) => a.id);
    let after: string | null = null;
    for (;;) {
      const documents: AutomationDocumentFacts[] = await this.facts.unhandled(
        userId,
        ids,
        BATCH,
        after
      );
      if (documents.length > 0) yield documents;
      after = documents.at(-1)?.id ?? null;
      if (documents.length < BATCH) return;
    }
  }

  /** True when the document no longer exists afterwards. */
  private async execute(
    runId: string,
    automation: AutomationRecord,
    document: AutomationDocumentFacts,
    refs: AutomationReferences
  ): Promise<boolean> {
    const steps: string[] = [];
    try {
      for (const action of automation.definition.actions) {
        steps.push(
          await this.actions.run(action, {
            automation,
            definition: automation.definition,
            document,
            refs,
          })
        );
        // The history of a document goes with it, so there is nothing left to write down.
        if (action.id === 'delete') return true;
      }
      await this.automations.finish(
        runId,
        automation.definition.question ? 'waiting' : 'done',
        steps
      );
    } catch (error: unknown) {
      this.logger.warn(`automation ${automation.id} on ${document.id}: ${describe(error)}`);
      await this.automations.finish(runId, 'failed', [...steps, `Angehalten: ${describe(error)}`]);
    }
    return false;
  }

  /** Switching on concerns new documents; a date that comes closer concerns existing ones too. */
  private async skipExisting(
    automation: AutomationRecord,
    definition: AutomationDefinition | undefined
  ): Promise<void> {
    const def = definition ?? automation.definition;
    if (def.events.some((e) => e.id === 'near' || isAutomationExtensionId(e.id))) return;
    const today = localDayAndHour(new Date()).day;
    for await (const documents of this.unhandled(automation.userId, [automation])) {
      const matching = documents.filter((d) => automationApplies(def, d, today));
      await this.automations.skip(
        automation.id,
        matching.map((d) => d.id)
      );
    }
  }

  private async get(userId: string, id: string): Promise<AutomationDto> {
    return this.toDto(await this.require(userId, id), await this.references(userId));
  }

  private async require(userId: string, id: string): Promise<AutomationRecord> {
    const automation = await this.automations.find(userId, id);
    if (!automation) throw new NotFoundError('Automation');
    return automation;
  }

  private toDto(r: AutomationRecord, refs: AutomationReferences): AutomationDto {
    return {
      id: r.id,
      name: r.name,
      icon: r.icon,
      enabled: r.enabled,
      definition: r.definition,
      catalog: r.catalog,
      problem: automationProblem(r.definition, refs),
      waiting: r.waiting,
      runs: r.runs,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private origin(raw: AutomationOrigin | undefined): AutomationOrigin | undefined {
    if (!raw) return undefined;
    const template = [...AUTOMATION_TEMPLATES, ...this.extension.templates].find(
      (t) => t.id === raw.id
    );
    if (!template || raw.version > template.version) {
      throw new ValidationError('marketplace.errors.unknownEntry');
    }
    return { id: raw.id, version: raw.version };
  }

  private name(raw: string): string {
    const name = raw.trim();
    if (!name) throw new ValidationError('Die Automation braucht einen Namen');
    if (name.length > AUTOMATION_LIMITS.nameMax) throw new ValidationError('Der Name ist zu lang');
    return name;
  }

  private icon(raw: string | undefined): string {
    return AUTOMATION_ICONS.find((i) => i === raw) ?? 'workflow';
  }
}
