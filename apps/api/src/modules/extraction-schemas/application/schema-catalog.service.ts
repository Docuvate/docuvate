// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomBytes } from 'node:crypto';

import {
  BUILTIN_SCHEMA_CATALOG,
  SCHEMA_CATALOG_CATEGORIES,
  type SchemaCatalogField,
  type SchemaMarketDto,
  type SchemaMarketEntryDto,
  type SchemaSubmissionDto,
  type SubmitSchemaRequest,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { PgExtractionSchemaRepository } from '../infrastructure/pg-extraction-schema.repository.js';
import {
  type CatalogEntryRow,
  PgSchemaCatalogRepository,
} from '../infrastructure/pg-schema-catalog.repository.js';

/** At most this many open submissions per person, so the review list stays manageable. */
const MAX_PENDING = 5;

function toMarketEntry(row: CatalogEntryRow, adoptions: Map<string, number>): SchemaMarketEntryDto {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    category: row.category,
    description: row.description,
    tags: row.tags,
    author: row.authorName || 'Community',
    version: row.version,
    license: row.license,
    fields: row.fields,
    source: 'community',
    adoptions: adoptions.get(row.id) ?? 0,
  };
}

function toSubmission(row: CatalogEntryRow): SchemaSubmissionDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon,
    category: row.category,
    tags: row.tags,
    fields: row.fields,
    authorName: row.authorName,
    note: row.note,
    status: row.status,
    replacesEntryId: row.replacesEntryId,
    reviewNote: row.reviewNote,
    createdAt: row.createdAt,
    reviewedAt: row.reviewedAt,
  };
}

@Injectable()
export class SchemaCatalogService {
  constructor(
    private readonly catalog: PgSchemaCatalogRepository,
    private readonly schemas: PgExtractionSchemaRepository
  ) {}

  async market(): Promise<SchemaMarketDto> {
    const [community, adoptions] = await Promise.all([
      this.catalog.published(),
      this.catalog.adoptions(),
    ]);
    const builtin: SchemaMarketEntryDto[] = BUILTIN_SCHEMA_CATALOG.map((e) => ({
      ...e,
      source: 'builtin',
      adoptions: adoptions.get(e.id) ?? 0,
    }));
    return {
      categories: [...SCHEMA_CATALOG_CATEGORIES],
      entries: [...builtin, ...community.map((r) => toMarketEntry(r, adoptions))],
    };
  }

  /** Current version of a marketplace entry, or null when it does not exist (or is not published). */
  async currentVersion(id: string): Promise<number | null> {
    const builtin = BUILTIN_SCHEMA_CATALOG.find((e) => e.id === id);
    if (builtin) return builtin.version;
    const row = await this.catalog.find(id);
    return row?.status === 'published' ? row.version : null;
  }

  async mine(userId: string): Promise<SchemaSubmissionDto[]> {
    return (await this.catalog.bySubmitter(userId)).map(toSubmission);
  }

  async pending(): Promise<SchemaSubmissionDto[]> {
    return (await this.catalog.byStatus('pending')).map(toSubmission);
  }

  async submit(
    tenantId: string,
    userId: string,
    body: SubmitSchemaRequest
  ): Promise<SchemaSubmissionDto> {
    if (!SCHEMA_CATALOG_CATEGORIES.some((c) => c.id === body.category)) {
      throw new ValidationError('schemaCatalog.errors.category');
    }
    if ((await this.catalog.countPendingBy(userId)) >= MAX_PENDING) {
      throw new ValidationError('schemaCatalog.errors.tooManyPending');
    }
    const schema = await this.schemas.find(tenantId, body.schemaId);
    if (!schema) throw new NotFoundError('schemaCatalog.errors.schemaNotFound');
    if (schema.draft.fields.length === 0)
      throw new ValidationError('schemaCatalog.errors.noFields');
    let replaces: string | null = null;
    if (body.replacesEntryId) {
      const target = await this.catalog.find(body.replacesEntryId);
      // Only the original submitter may publish new versions of a community entry.
      if (target?.status !== 'published' || target.submittedBy !== userId) {
        throw new ValidationError('schemaCatalog.errors.notYourEntry');
      }
      replaces = target.id;
    }
    // Submissions carry the definition only: names, field labels, descriptions and examples the user typed.
    const fields: SchemaCatalogField[] = schema.draft.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.fieldType === 'number' ? 'decimal' : f.fieldType,
      required: f.required,
      description: f.description,
      examples: [],
    }));
    const id = 'c-' + randomBytes(6).toString('hex');
    await this.catalog.insert({
      id,
      name: schema.name,
      description: schema.description,
      icon: schema.icon,
      category: body.category,
      tags: (body.tags ?? [])
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      fields,
      authorName: (body.authorName ?? '').trim().slice(0, 80),
      note: (body.note ?? '').trim().slice(0, 1000),
      replacesEntryId: replaces,
      submittedBy: userId,
      submittedTenant: tenantId,
    });
    const row = await this.catalog.find(id);
    if (!row) throw new NotFoundError('schemaCatalog.errors.schemaNotFound');
    return toSubmission(row);
  }

  async review(
    id: string,
    reviewer: string,
    decision: 'publish' | 'reject',
    note: string
  ): Promise<void> {
    const row = await this.catalog.find(id);
    if (row?.status !== 'pending') throw new NotFoundError('schemaCatalog.errors.notPending');
    if (decision === 'reject') await this.catalog.reject(id, reviewer, note);
    else await this.catalog.publish(id, reviewer, note);
  }
}
