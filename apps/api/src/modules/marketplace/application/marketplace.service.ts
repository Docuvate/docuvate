// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomBytes } from 'node:crypto';

import {
  type AdoptLabelSetResultDto,
  AUTOMATION_TEMPLATES,
  BUILTIN_LABEL_SETS,
  BUILTIN_SCHEMA_CATALOG,
  type LabelCatalogLabel,
  type LabelSetEntry,
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_REJECTION_MIN_LENGTH,
  type MarketplaceDto,
  type MarketplaceKind,
  type MarketplaceSubmissionDto,
  type PublicMarketplaceDto,
  type SchemaCatalogField,
  type SubmitMarketplaceRequest,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { TAXONOMY_REPOSITORY, type TaxonomyRepository } from '../../../shared/domain/ports.js';
import { findNearDuplicateTag } from '../../../shared/domain/tag-name-uniqueness.js';
import { AutomationExtensionHooks } from '../../../shared/infrastructure/extensions/automation-extension-hooks.js';
import { normalizeSchemaIcon } from '../../extraction-schemas/domain/extraction-schema.js';
import { PgExtractionSchemaRepository } from '../../extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import {
  type MarketplaceEntryRow,
  PgMarketplaceRepository,
} from '../infrastructure/pg-marketplace.repository.js';

/** At most this many open submissions per person, so the review list stays manageable. */
const MAX_PENDING = 5;
const MAX_LABELS_PER_SET = 40;
const PUBLIC_LIST_TTL_MS = 60_000;

function toSubmission(row: MarketplaceEntryRow): MarketplaceSubmissionDto {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    description: row.description,
    icon: row.icon,
    category: row.category,
    tags: row.tags,
    fields: row.fields,
    labels: row.labels,
    authorName: row.authorName,
    note: row.note,
    status: row.status,
    replacesEntryId: row.replacesEntryId,
    reviewNote: row.reviewNote,
    createdAt: row.createdAt,
    reviewedAt: row.reviewedAt,
  };
}

function communityBase(row: MarketplaceEntryRow) {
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
    source: 'community' as const,
  };
}

@Injectable()
export class MarketplaceService {
  private publicList: { value: PublicMarketplaceDto; until: number } | null = null;

  constructor(
    private readonly market: PgMarketplaceRepository,
    private readonly schemas: PgExtractionSchemaRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    private readonly extension: AutomationExtensionHooks
  ) {}

  /** Shipped entries first, then published submissions. */
  private async entries() {
    const community = await this.market.published();
    return {
      schemas: [
        ...BUILTIN_SCHEMA_CATALOG.map((e) => ({ ...e, source: 'builtin' as const })),
        ...community
          .filter((r) => r.kind === 'schema')
          .map((r) => ({ ...communityBase(r), fields: r.fields })),
      ],
      labelSets: [
        ...BUILTIN_LABEL_SETS.map((e) => ({ ...e, source: 'builtin' as const })),
        ...community
          .filter((r) => r.kind === 'labels')
          .map((r) => ({ ...communityBase(r), labels: r.labels })),
      ],
    };
  }

  async list(): Promise<MarketplaceDto> {
    const [{ schemas, labelSets }, adoptions] = await Promise.all([
      this.entries(),
      this.market.adoptions(),
    ]);
    return {
      categories: [...MARKETPLACE_CATEGORIES],
      schemas: schemas.map((e) => ({ ...e, adoptions: adoptions.schema.get(e.id) ?? 0 })),
      labelSets: labelSets.map((e) => ({ ...e, adoptions: adoptions.labels.get(e.id) ?? 0 })),
      automations: [...AUTOMATION_TEMPLATES, ...this.extension.templates],
    };
  }

  /** For visitors without an account; kept for a minute, because anyone may ask. */
  async listPublic(): Promise<PublicMarketplaceDto> {
    if (this.publicList && this.publicList.until > Date.now()) return this.publicList.value;
    const value: PublicMarketplaceDto = {
      categories: [...MARKETPLACE_CATEGORIES],
      ...(await this.entries()),
      automations: [...AUTOMATION_TEMPLATES],
    };
    this.publicList = { value, until: Date.now() + PUBLIC_LIST_TTL_MS };
    return value;
  }

  /** Current version of a marketplace entry, or null when it does not exist (or is not published). */
  async currentVersion(kind: MarketplaceKind, id: string): Promise<number | null> {
    const builtin =
      kind === 'schema'
        ? BUILTIN_SCHEMA_CATALOG.find((e) => e.id === id)
        : BUILTIN_LABEL_SETS.find((e) => e.id === id);
    if (builtin) return builtin.version;
    const row = await this.market.find(id);
    return row?.status === 'published' && row.kind === kind ? row.version : null;
  }

  private async labelSet(id: string): Promise<LabelSetEntry | null> {
    const builtin = BUILTIN_LABEL_SETS.find((e) => e.id === id);
    if (builtin) return builtin;
    const row = await this.market.find(id);
    if (row?.status !== 'published' || row.kind !== 'labels') return null;
    return { ...communityBase(row), labels: row.labels };
  }

  /**
   * Creates the set's labels that the workspace does not have yet. Existing labels (same or nearly
   * the same name) keep their name and color; they only receive the description if theirs is empty.
   */
  async adoptLabelSet(
    tenantId: string,
    setId: string,
    names?: string[]
  ): Promise<AdoptLabelSetResultDto> {
    const set = await this.labelSet(setId);
    if (!set) throw new NotFoundError('marketplace.errors.unknownEntry');
    const wanted = names?.length ? new Set(names.map((n) => n.trim().toLowerCase())) : null;
    const existing = await this.taxonomy.listTags(tenantId);
    const result: AdoptLabelSetResultDto = { created: 0, updated: 0, skipped: 0 };
    for (const label of set.labels) {
      if (wanted && !wanted.has(label.name.trim().toLowerCase())) continue;
      const near = findNearDuplicateTag(label.name, existing);
      const match = near ? existing.find((t) => t.id === near.id) : undefined;
      if (match) {
        const fillDescription = !match.description && label.description;
        const bumpVersion = match.catalog?.id === set.id && match.catalog.version < set.version;
        if (fillDescription || bumpVersion) {
          await this.taxonomy.updateTag(match.id, tenantId, {
            description: fillDescription ? label.description : undefined,
            catalog: bumpVersion ? { id: set.id, version: set.version } : undefined,
          });
          result.updated += 1;
        } else {
          result.skipped += 1;
        }
        continue;
      }
      const tag = await this.taxonomy.createTag(tenantId, label.name, {
        color: label.color || null,
        description: label.description,
        catalog: { id: set.id, version: set.version },
      });
      await this.market.recordLabelAdoption(tag.id, set.id, tenantId);
      existing.push(tag);
      result.created += 1;
    }
    return result;
  }

  async mine(userId: string): Promise<MarketplaceSubmissionDto[]> {
    return (await this.market.bySubmitter(userId)).map(toSubmission);
  }

  async pending(): Promise<MarketplaceSubmissionDto[]> {
    return (await this.market.byStatus('pending')).map(toSubmission);
  }

  async submit(
    tenantId: string,
    userId: string,
    body: SubmitMarketplaceRequest
  ): Promise<MarketplaceSubmissionDto> {
    if (!MARKETPLACE_CATEGORIES.some((c) => c.id === body.category)) {
      throw new ValidationError('marketplace.errors.category');
    }
    if ((await this.market.countPendingBy(userId)) >= MAX_PENDING) {
      throw new ValidationError('marketplace.errors.tooManyPending');
    }
    let replaces: string | null = null;
    if (body.replacesEntryId) {
      const target = await this.market.find(body.replacesEntryId);
      // Only the original submitter may publish new versions of a community entry.
      if (
        target?.status !== 'published' ||
        target.kind !== body.kind ||
        target.submittedBy !== userId
      ) {
        throw new ValidationError('marketplace.errors.notYourEntry');
      }
      replaces = target.id;
    }
    const content =
      body.kind === 'schema'
        ? await this.schemaContent(tenantId, body)
        : await this.labelContent(tenantId, body);
    const id = 'c-' + randomBytes(6).toString('hex');
    await this.market.insert({
      id,
      kind: body.kind,
      ...content,
      category: body.category,
      tags: (body.tags ?? [])
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      authorName: (body.authorName ?? '').trim().slice(0, 80),
      note: (body.note ?? '').trim().slice(0, 1000),
      replacesEntryId: replaces,
      submittedBy: userId,
      submittedTenant: tenantId,
    });
    const row = await this.market.find(id);
    if (!row) throw new NotFoundError('marketplace.errors.unknownEntry');
    return toSubmission(row);
  }

  /** Submissions carry definitions only: what the user typed, never example values or documents. */
  private async schemaContent(tenantId: string, body: SubmitMarketplaceRequest) {
    const schema = body.schemaId ? await this.schemas.find(tenantId, body.schemaId) : null;
    if (!schema) throw new NotFoundError('marketplace.errors.schemaNotFound');
    if (schema.draft.fields.length === 0) throw new ValidationError('marketplace.errors.noFields');
    const fields: SchemaCatalogField[] = schema.draft.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.fieldType === 'number' ? 'decimal' : f.fieldType,
      required: f.required,
      description: f.description,
      examples: [],
      ...(f.role ? { role: f.role } : {}),
    }));
    return {
      name: schema.name,
      description: schema.description,
      icon: schema.icon,
      fields,
      labels: [],
    };
  }

  private async labelContent(tenantId: string, body: SubmitMarketplaceRequest) {
    const name = (body.name ?? '').trim();
    if (!name) throw new ValidationError('marketplace.errors.nameRequired');
    const ids = new Set(body.labelIds ?? []);
    const tags = (await this.taxonomy.listTags(tenantId)).filter(
      (t) => ids.has(t.id) && !t.isInbox
    );
    if (tags.length === 0) throw new ValidationError('marketplace.errors.noLabels');
    if (tags.length > MAX_LABELS_PER_SET)
      throw new ValidationError('marketplace.errors.tooManyLabels');
    const labels: LabelCatalogLabel[] = tags.map((t) => ({
      name: t.name,
      color: t.color ?? '',
      description: t.description,
    }));
    return {
      name: name.slice(0, 80),
      description: (body.description ?? '').trim().slice(0, 500),
      icon: normalizeSchemaIcon(body.icon),
      fields: [],
      labels,
    };
  }

  async review(
    id: string,
    reviewer: string,
    decision: 'publish' | 'reject',
    note: string
  ): Promise<void> {
    const row = await this.market.find(id);
    if (row?.status !== 'pending') throw new NotFoundError('marketplace.errors.notPending');
    if (decision === 'reject' && note.length < MARKETPLACE_REJECTION_MIN_LENGTH) {
      throw new ValidationError('marketplace.errors.reasonRequired');
    }
    if (decision === 'reject') await this.market.reject(id, reviewer, note);
    else await this.market.publish(id, reviewer, note);
  }
}
