// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DataRevisionDto,
  DataViewCellDto,
  DataViewDto,
  DataViewLayer,
  ExtractionSchemaDefinition,
  PublishDataRowsResponse,
  SchemaQualityDto,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { activeDefinition, type ExtractionSchemaRecord } from '../domain/extraction-schema.js';
import { PgDataViewRepository } from '../infrastructure/pg-data-view.repository.js';
import { PgExtractionSchemaRepository } from '../infrastructure/pg-extraction-schema.repository.js';

const ROW_LIMIT = 500;
const PUBLISH_LIMIT = 200;

function cellOf(
  values: Record<string, DataViewCellDto>,
  key: string
): DataViewCellDto | undefined {
  return Object.hasOwn(values, key) ? values[key] : undefined;
}

/** Same values, same confirmation: publishing again would add nothing. */
function sameValues(
  a: Record<string, DataViewCellDto>,
  b: Record<string, DataViewCellDto>
): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const x = cellOf(a, key);
    const y = cellOf(b, key);
    if (!x || !y) return false;
    if (x.text !== y.text || x.confirmed !== y.confirmed) return false;
  }
  return true;
}

function restrict(
  values: Record<string, DataViewCellDto>,
  keys: readonly string[]
): Record<string, DataViewCellDto> {
  const out: Record<string, DataViewCellDto> = {};
  for (const key of keys) {
    const cell = cellOf(values, key);
    if (cell) out[key] = cell;
  }
  return out;
}

@Injectable()
export class DataViewService {
  constructor(
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly data: PgDataViewRepository
  ) {}

  async view(tenantId: string, schemaId: string, layer: DataViewLayer): Promise<DataViewDto> {
    const { schema, definition } = await this.active(tenantId, schemaId);
    const keys = definition.fields.map((f) => f.key);
    const base = {
      schemaId: schema.id,
      schemaName: schema.name,
      schemaVersion: schema.activeVersion ?? 0,
      layer,
      columns: definition.fields.map((f) => ({
        key: f.key,
        label: f.label,
        fieldType: f.fieldType,
        required: f.required,
      })),
    };
    if (layer === 'published') {
      const ids = await this.data.publishedDocumentIds(tenantId, schemaId, ROW_LIMIT);
      const page = ids.slice(0, ROW_LIMIT);
      const latest = await this.data.revisions(tenantId, schemaId, page, true);
      const current = await this.data.currentValues(tenantId, [], keys, ROW_LIMIT, page);
      const titles = new Map(current.rows.map((r) => [r.documentId, r]));
      return {
        ...base,
        rows: page.flatMap((documentId) => {
          const revision = latest.get(documentId)?.[0];
          if (!revision) return [];
          const now = titles.get(documentId);
          return [
            {
              documentId,
              title: now?.title ?? documentId,
              values: revision.values,
              publishedRevision: revision.revision,
              changedSincePublished: now
                ? !sameValues(restrict(now.values, keys), revision.values)
                : false,
            },
          ];
        }),
        truncated: ids.length > ROW_LIMIT,
      };
    }
    const current = await this.data.currentValues(tenantId, definition.labelIds, keys, ROW_LIMIT);
    const latest = await this.data.revisions(
      tenantId,
      schemaId,
      current.rows.map((r) => r.documentId),
      true
    );
    return {
      ...base,
      rows: current.rows.map((row) => {
        const revision = latest.get(row.documentId)?.[0];
        return {
          documentId: row.documentId,
          title: row.title,
          values: row.values,
          publishedRevision: revision?.revision ?? null,
          changedSincePublished: revision ? !sameValues(row.values, revision.values) : false,
        };
      }),
      truncated: current.truncated,
    };
  }

  /** Extraction quality per field, from the people's confirmations and corrections. */
  async quality(tenantId: string, schemaId: string): Promise<SchemaQualityDto> {
    const { schema, definition } = await this.active(tenantId, schemaId);
    const keys = definition.fields.map((f) => f.key);
    const current = await this.data.currentValues(tenantId, definition.labelIds, keys, ROW_LIMIT);
    const ids = current.rows.map((r) => r.documentId);
    const decisions = await this.data.fieldDecisions(tenantId, ids, keys);
    const documents = current.rows.length;
    return {
      schemaId: schema.id,
      schemaVersion: schema.activeVersion ?? 0,
      documents,
      truncated: current.truncated,
      fields: definition.fields.map((f) => {
        const d = decisions.get(f.key) ?? { confirmed: 0, corrected: 0, added: 0 };
        const withValue = current.rows.filter((r) => cellOf(r.values, f.key)).length;
        const reviewed = d.confirmed + d.corrected;
        return {
          key: f.key,
          label: f.label,
          withValue,
          ...d,
          accuracy: reviewed > 0 ? d.confirmed / reviewed : null,
          coverage: documents > 0 ? withValue / documents : null,
        };
      }),
    };
  }

  /** Freezes the current values of the given documents as new revisions. */
  async publish(
    tenantId: string,
    schemaId: string,
    documentIds: readonly string[]
  ): Promise<PublishDataRowsResponse> {
    const unique = [...new Set(documentIds)];
    if (unique.length === 0) throw new ValidationError('Keine Dokumente ausgewählt');
    if (unique.length > PUBLISH_LIMIT) {
      throw new ValidationError(`Höchstens ${String(PUBLISH_LIMIT)} Dokumente auf einmal`);
    }
    const { schema, definition } = await this.active(tenantId, schemaId);
    const keys = definition.fields.map((f) => f.key);
    const current = await this.data.currentValues(
      tenantId,
      definition.labelIds,
      keys,
      unique.length,
      unique
    );
    const found = new Set(current.rows.map((r) => r.documentId));
    const missing = unique.filter((id) => !found.has(id));
    if (missing.length > 0) {
      throw new ValidationError('Mindestens ein Dokument gehört nicht zu diesem Schema');
    }
    const latest = await this.data.revisions(tenantId, schemaId, unique, true);
    const response: PublishDataRowsResponse = { published: [], unchanged: [] };
    for (const row of current.rows) {
      const previous = latest.get(row.documentId)?.[0];
      if (previous && sameValues(row.values, previous.values)) {
        response.unchanged.push(row.documentId);
        continue;
      }
      const revision = await this.data.insertRevision(
        tenantId,
        row.documentId,
        schemaId,
        schema.activeVersion ?? 1,
        row.values
      );
      response.published.push({ documentId: row.documentId, revision });
    }
    return response;
  }

  async revisions(
    tenantId: string,
    schemaId: string,
    documentId: string
  ): Promise<DataRevisionDto[]> {
    await this.active(tenantId, schemaId);
    const all = await this.data.revisions(tenantId, schemaId, [documentId], false);
    return all.get(documentId) ?? [];
  }

  private async active(
    tenantId: string,
    schemaId: string
  ): Promise<{ schema: ExtractionSchemaRecord; definition: ExtractionSchemaDefinition }> {
    const schema = await this.schemas.find(tenantId, schemaId);
    if (!schema) throw new NotFoundError('extraction schema');
    const definition = activeDefinition(schema);
    if (!definition) throw new ValidationError('Das Schema ist noch nicht aktiv');
    return { schema, definition };
  }
}
