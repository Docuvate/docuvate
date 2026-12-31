// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type AutomationAction,
  type AutomationAnswer,
  type AutomationDefinition,
  type AutomationDocumentFacts,
  automationFieldSubject,
  type AutomationReferences,
  automationValueOf,
  fillAutomationText,
  isAutomationExtensionId,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { buildUserAuthorizationSubject } from '../../../shared/domain/user-authorization-subject.js';
import { AutomationExtensionHooks } from '../../../shared/infrastructure/extensions/automation-extension-hooks.js';
import { INSTANCE_ROLE_MEMBER } from '../../auth/domain/instance-role.constants.js';
import {
  createTransactionalMailer,
  type TransactionalMailer,
} from '../../auth/infrastructure/mail/transactional-mailer.js';
import { ExportToConnectorUseCase } from '../../connectors/application/connector-sync.use-cases.js';
import { ConfirmDocumentFieldUseCase } from '../../document-regions/application/confirm-document-field.use-case.js';
import { DeleteDocumentUseCase } from '../../documents/application/delete-document.use-case.js';
import { MoveDocumentsUseCase } from '../../documents/application/move-documents.use-case.js';
import { RequeueDocumentExtractionUseCase } from '../../documents/application/requeue-document-extraction.use-case.js';
import { DataViewService } from '../../extraction-schemas/application/data-view.service.js';
import { PersonScopeResolver } from '../../extraction-schemas/application/person-scope.js';
import { activeDefinition } from '../../extraction-schemas/domain/extraction-schema.js';
import { PgExtractionSchemaRepository } from '../../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import {
  AssignDocumentTagUseCase,
  RemoveDocumentTagUseCase,
} from '../../labels/application/document-label.use-cases.js';
import { globalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';
import {
  type AutomationRecord,
  PgAutomationRepository,
} from '../infrastructure/pg-automation.repository.js';
import { AgentsService } from './agents.service.js';

function csvCell(value: string): string {
  // A leading = + - @ would be run as a formula by spreadsheet programs.
  const safe = /^[=+@\t\r]/.test(value) || /^-(?![\d.,])/.test(value) ? `'${value}` : value;
  return /[";\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function factsAsCsv(doc: AutomationDocumentFacts): string {
  const rows = [
    ['Dokument', ...doc.fields.map((f) => f.label)],
    [doc.title, ...doc.fields.map((f) => f.text)],
  ];
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
}

interface ActionContext {
  automation: AutomationRecord;
  definition: AutomationDefinition;
  document: AutomationDocumentFacts;
  refs: AutomationReferences;
}

/** Carries out one action through the same use cases the REST API uses. */
@Injectable()
export class AutomationActionsService {
  private readonly mailer: TransactionalMailer = createTransactionalMailer();

  constructor(
    private readonly automations: PgAutomationRepository,
    private readonly agents: AgentsService,
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly data: DataViewService,
    private readonly move: MoveDocumentsUseCase,
    private readonly remove: DeleteDocumentUseCase,
    private readonly requeue: RequeueDocumentExtractionUseCase,
    private readonly addLabel: AssignDocumentTagUseCase,
    private readonly removeLabel: RemoveDocumentTagUseCase,
    private readonly confirmField: ConfirmDocumentFieldUseCase,
    private readonly exporter: ExportToConnectorUseCase,
    private readonly people: PersonScopeResolver,
    private readonly extension: AutomationExtensionHooks
  ) {}

  /** Returns what was done, as one line for the log. */
  async run(action: AutomationAction | AutomationAnswer, ctx: ActionContext): Promise<string> {
    const { automation, definition, document, refs } = ctx;
    const owner = automation.userId;
    const raw = automationValueOf(definition, action.value);
    const id = typeof raw === 'string' ? raw : '';
    const named = (list: { id: string; name: string }[]) => {
      const hit = list.find((x) => x.id === id);
      if (!hit) throw new NotFoundError('Das Ziel gibt es nicht mehr');
      return hit.name;
    };
    const subject = buildUserAuthorizationSubject({
      id: owner,
      installationRole: INSTANCE_ROLE_MEMBER,
    });
    if (isAutomationExtensionId(action.id)) {
      const own = this.extension.actions.find((a) => a.id === action.id);
      if (!own) throw new NotFoundError('Die Aktion gibt es nicht mehr');
      return own.run({
        userId: owner,
        documentId: document.id,
        value: raw,
        options: action.options ?? {},
        automationName: automation.name,
      });
    }
    switch (action.id) {
      case 'folder': {
        const name = named(refs.folders);
        await this.move.execute(owner, { documentIds: [document.id], folderId: id });
        return `In „${name}“ abgelegt`;
      }
      case 'label': {
        const name = named(refs.labels);
        await this.addLabel.execute(document.id, owner, id, { learnFromEmbedding: false });
        return `Label „${name}“ vergeben`;
      }
      case 'unlabel': {
        const name = named(refs.labels);
        await this.removeLabel.execute(document.id, owner, id);
        return `Label „${name}“ entfernt`;
      }
      case 'schema': {
        const name = named(refs.schemas);
        const schema = await this.schemas.find(owner, id);
        const labelId = schema ? activeDefinition(schema)?.labelIds.at(0) : undefined;
        if (!labelId) throw new ValidationError(`„${name}“ hat kein Label, das es zuweist`);
        await this.addLabel.execute(document.id, owner, labelId, { learnFromEmbedding: false });
        await this.requeue.execute(document.id, owner);
        return `Dokumentart „${name}“ gesetzt`;
      }
      case 'publish': {
        if (!document.schemaId) throw new ValidationError('Das Dokument hat keine Dokumentart');
        await this.data.publish(owner, document.schemaId, [document.id]);
        return 'Daten veröffentlicht';
      }
      case 'mail': {
        // The person may have left the workspace or be suspended since they made the automation.
        const reads = await this.people.tenantOf(automation.createdBy);
        const to = reads === owner ? await this.automations.emailOf(automation.createdBy) : null;
        if (!to || !this.mailer.configured) throw new ValidationError('E-Mail ist nicht möglich');
        const link = `${(process.env['WEB_ORIGIN'] ?? 'http://localhost:5173').replace(/\/$/, '')}/doc/${document.id}`;
        await this.mailer.send({
          to,
          subject: `${automation.name}: ${document.title}`.replaceAll(/[\r\n]+/g, ' '),
          text: `Die Automation „${automation.name}“ meldet das Dokument „${document.title}“.\n\n${link}\n`,
        });
        return 'E-Mail gesendet';
      }
      case 'send': {
        const name = named(refs.connectors);
        await this.exporter.execute(
          owner,
          id,
          document.id,
          subject,
          undefined,
          action.payload === 'csv'
            ? {
                filename: `${document.title.replaceAll(/[\\/:*?"<>|]/g, '_')}.csv`,
                mimeType: 'text/csv',
                buffer: Buffer.from(factsAsCsv(document), 'utf8'),
              }
            : undefined
        );
        return `An „${name}“ gesendet`;
      }
      case 'agent': {
        const name = named(refs.agents);
        await this.agents.order(owner, id, {
          documentId: document.id,
          automationId: automation.id,
          order: fillAutomationText(action.order ?? '', definition, document, refs),
        });
        return `Agent „${name}“ beauftragt`;
      }
      case 'confirm': {
        const f = automationFieldSubject(('field' in action ? action.field : null) ?? '');
        const own = f?.schemaId === document.schemaId ? f : undefined;
        const field = document.fields.find((x) => x.key === own?.key);
        if (!field?.text) {
          throw new ValidationError('Das Dokument hat keinen Wert für dieses Feld');
        }
        await this.confirmField.execute(
          document.id,
          owner,
          subject,
          globalFieldStorageKey(field.key),
          field.text
        );
        return `„${field.label}“ bestätigt`;
      }
      case 'delete':
        await this.remove.execute(document.id, owner, { actorId: null, actorKind: 'system' });
        return 'Dokument gelöscht';
      case 'off':
        await this.automations.update(owner, automation.id, { enabled: false });
        return 'Automation ausgeschaltet';
      case 'open':
        return 'Dokument geöffnet';
      case 'none':
        return 'Nichts weiter getan';
    }
  }
}
