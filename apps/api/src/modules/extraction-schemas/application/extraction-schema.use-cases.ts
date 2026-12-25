// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type CreateExtractionSchemaRequest,
  EXTRACTION_SCHEMA_LIMITS,
  type ExtractionSchemaDefinition,
  type ExtractionSchemaDto,
  type UpdateExtractionSchemaRequest,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { DeletionExtensionHooks } from '../../../shared/infrastructure/extensions/deletion-extension-hooks.js';
import { MarketplaceService } from '../../marketplace/application/marketplace.service.js';
import {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../recognized-fields/application/recognized-field.use-cases.js';
import {
  activeDefinition,
  conflictingKeys,
  definitionsEqual,
  EMPTY_DEFINITION,
  type ExtractionSchemaRecord,
  normalizeSchemaDefinition,
  normalizeSchemaDescription,
  normalizeSchemaIcon,
  normalizeSchemaName,
  planRecognizedFields,
} from '../domain/extraction-schema.js';
import { PgExtractionSchemaRepository } from '../infrastructure/pg-extraction-schema.repository.js';

function toExtractionSchemaDto(record: ExtractionSchemaRecord): ExtractionSchemaDto {
  const active = activeDefinition(record);
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    icon: record.icon,
    draft: record.draft,
    activeVersion: record.activeVersion,
    hasUnpublishedChanges: active === null ? true : !definitionsEqual(active, record.draft),
    versions: record.versions,
    documentCount: record.documentCount,
    catalog: record.catalog,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

@Injectable()
export class ExtractionSchemaService {
  constructor(
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly listFields: ListRecognizedFieldsUseCase,
    private readonly replaceFields: ReplaceRecognizedFieldsUseCase,
    private readonly marketplace: MarketplaceService,
    private readonly deletionHooks: DeletionExtensionHooks
  ) {}

  async list(tenantId: string): Promise<ExtractionSchemaDto[]> {
    const records = await this.schemas.list(tenantId);
    return records.map(toExtractionSchemaDto);
  }

  async get(tenantId: string, id: string): Promise<ExtractionSchemaDto> {
    return toExtractionSchemaDto(await this.require(tenantId, id));
  }

  async create(
    tenantId: string,
    body: CreateExtractionSchemaRequest
  ): Promise<ExtractionSchemaDto> {
    let catalog: { id: string; version: number } | null = null;
    if (body.catalog) {
      const current = await this.marketplace.currentVersion('schema', body.catalog.id);
      if (current === null) throw new ValidationError('marketplace.errors.unknownEntry');
      catalog = { id: body.catalog.id, version: Math.min(body.catalog.version, current) };
    }
    const id = await this.schemas.create(tenantId, {
      name: normalizeSchemaName(body.name),
      description: normalizeSchemaDescription(body.description),
      icon: normalizeSchemaIcon(body.icon),
      draft: normalizeSchemaDefinition(body.draft ?? EMPTY_DEFINITION),
      catalog,
    });
    return this.get(tenantId, id);
  }

  async update(
    tenantId: string,
    id: string,
    body: UpdateExtractionSchemaRequest
  ): Promise<ExtractionSchemaDto> {
    await this.require(tenantId, id);
    await this.schemas.update(tenantId, id, {
      name: body.name === undefined ? undefined : normalizeSchemaName(body.name),
      description:
        body.description === undefined ? undefined : normalizeSchemaDescription(body.description),
      icon: body.icon === undefined ? undefined : normalizeSchemaIcon(body.icon),
      draft: body.draft === undefined ? undefined : normalizeSchemaDefinition(body.draft),
      catalogVersion: body.catalogVersion,
    });
    return this.get(tenantId, id);
  }

  /** Freezes the draft as a new version, makes it active and updates recognition. */
  async publish(
    tenantId: string,
    id: string,
    note: string | undefined
  ): Promise<ExtractionSchemaDto> {
    const schema = await this.require(tenantId, id);
    const draft = normalizeSchemaDefinition(schema.draft);
    if (draft.fields.length === 0) {
      throw new ValidationError('Ein Schema braucht mindestens ein Feld, bevor es aktiv wird');
    }
    const trimmed = (note ?? '').trim().slice(0, EXTRACTION_SCHEMA_LIMITS.noteMax);
    await this.syncRecognizedFields(tenantId, schema, draft);
    await this.schemas.publish(tenantId, id, draft, trimmed);
    return this.get(tenantId, id);
  }

  /** Makes an earlier version active again (rollback) without touching the draft. */
  async activate(tenantId: string, id: string, version: number): Promise<ExtractionSchemaDto> {
    const schema = await this.require(tenantId, id);
    const target = schema.versions.find((v) => v.version === version);
    if (!target) throw new NotFoundError('extraction schema version');
    await this.syncRecognizedFields(tenantId, schema, target.definition);
    await this.schemas.setActiveVersion(tenantId, id, version);
    return this.get(tenantId, id);
  }

  /** Stops recognition for the schema's fields; values already on documents stay. */
  async deactivate(tenantId: string, id: string): Promise<ExtractionSchemaDto> {
    const schema = await this.require(tenantId, id);
    await this.syncRecognizedFields(tenantId, schema, null);
    await this.schemas.setActiveVersion(tenantId, id, null);
    return this.get(tenantId, id);
  }

  async delete(tenantId: string, id: string): Promise<void> {
    const schema = await this.require(tenantId, id);
    await this.deletionHooks.beforeDeletion({ kind: 'schema', userId: tenantId, schemaId: id });
    await this.syncRecognizedFields(tenantId, schema, null);
    await this.schemas.delete(tenantId, id);
  }

  private async require(tenantId: string, id: string): Promise<ExtractionSchemaRecord> {
    const schema = await this.schemas.find(tenantId, id);
    if (!schema) throw new NotFoundError('extraction schema');
    return schema;
  }

  /** Refuses a key that another active schema uses with a different type, then applies the plan. */
  private async syncRecognizedFields(
    tenantId: string,
    schema: ExtractionSchemaRecord,
    next: ExtractionSchemaDefinition | null
  ): Promise<void> {
    const others = (await this.schemas.list(tenantId))
      .filter((s) => s.id !== schema.id)
      .flatMap((s) => activeDefinition(s) ?? []);
    const conflicts = next ? conflictingKeys(next, others) : [];
    if (conflicts.length > 0) {
      throw new ValidationError(
        `Diese Felder gibt es in einem anderen aktiven Schema schon mit einem anderen Typ: ${conflicts.join(', ')}`
      );
    }
    const current = await this.listFields.execute(tenantId);
    const plan = planRecognizedFields(current, activeDefinition(schema), next, others);
    await this.replaceFields.execute(tenantId, {
      fields: plan.map((field, index) => ({ ...field, sortOrder: index })),
    });
  }
}
