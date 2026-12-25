// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type AutomationDocumentFacts,
  type AutomationFieldFact,
  type DocumentFieldValuesPageDto,
  FIELD_REVIEW_CONFIDENCE,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import { AutomationExtensionHooks } from '../../../shared/infrastructure/extensions/automation-extension-hooks.js';
import { globalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';
import { normalizeFieldValue } from '../../search/domain/normalize-field-value.js';
import { activeDefinition, type ExtractionSchemaRecord } from '../domain/extraction-schema.js';
import {
  type DocumentBaseRow,
  PgDocumentFactsRepository,
  type StoredValueRow,
  valuesByDocument,
} from '../infrastructure/pg-document-facts.repository.js';
import { PgExtractionSchemaRepository } from '../infrastructure/pg-extraction-schema.repository.js';
import { currencyOfAmountText } from './deadlines.service.js';

const PAGE_LIMIT = 500;

/** The active schema of a document: by label first, else one that applies to all documents. */
function schemaOfDocument(
  labelIds: readonly string[],
  schemas: readonly ExtractionSchemaRecord[]
): ExtractionSchemaRecord | null {
  const active = schemas.filter((s) => activeDefinition(s) !== null);
  const labels = (s: ExtractionSchemaRecord) => activeDefinition(s)?.labelIds ?? [];
  return (
    active.find((s) => labels(s).some((id) => labelIds.includes(id))) ??
    active.find((s) => labels(s).length === 0) ??
    null
  );
}

function factsOf(
  doc: DocumentBaseRow,
  values: readonly StoredValueRow[],
  schemas: readonly ExtractionSchemaRecord[]
): AutomationDocumentFacts {
  const schema = schemaOfDocument(doc.label_ids, schemas);
  const definition = schema ? activeDefinition(schema) : null;
  let settled = definition !== null;
  const fields = (definition?.fields ?? []).map<AutomationFieldFact>((f) => {
    const stored = values.find((v) => v.storage_key === globalFieldStorageKey(f.key));
    const text = stored?.text.trim() ?? '';
    const n = normalizeFieldValue(text, f.fieldType);
    const confirmed = stored?.confirmed === true;
    if (!confirmed && (text ? (stored?.confidence ?? 0) < FIELD_REVIEW_CONFIDENCE : f.required)) {
      settled = false;
    }
    return {
      key: f.key,
      label: f.label,
      type: f.fieldType,
      text,
      date: f.fieldType === 'date' ? (stored?.date ?? n.dateIso) : null,
      numeric: n.numeric,
      currency: f.fieldType === 'currency' ? currencyOfAmountText(text) : null,
      role: f.role ?? null,
      confirmed,
    };
  });
  return {
    id: doc.id,
    title: doc.title,
    schemaId: schema?.id ?? null,
    schemaName: schema?.name ?? null,
    folderId: doc.folder_id,
    labelIds: doc.label_ids,
    fields,
    settled,
  };
}

/** What Docuvate knows about documents right now, in the shape automations work with. */
@Injectable()
export class DocumentFactsService {
  constructor(
    private readonly documents: PgDocumentFactsRepository,
    private readonly schemas: PgExtractionSchemaRepository,
    private readonly extension: AutomationExtensionHooks
  ) {}

  valuesPage(tenantId: string, after: string | null): Promise<DocumentFieldValuesPageDto> {
    return this.documents.valuesPage(tenantId, after, PAGE_LIMIT);
  }

  fingerprint(tenantId: string): Promise<string> {
    return this.documents.fingerprint(tenantId);
  }

  async unhandled(
    tenantId: string,
    automationIds: readonly string[],
    limit: number,
    after: string | null = null
  ): Promise<AutomationDocumentFacts[]> {
    const docs = await this.documents.unhandled(tenantId, automationIds, limit, after);
    if (docs.length === 0) return [];
    const ids = docs.map((d) => d.id);
    const [schemas, values, dates] = await Promise.all([
      this.schemas.list(tenantId),
      this.documents.values(tenantId, ids),
      this.extension.dates(tenantId, ids),
    ]);
    const byDoc = valuesByDocument(values);
    return docs.map((d) => ({
      ...factsOf(d, byDoc.get(d.id) ?? [], schemas),
      extensionDates: dates.get(d.id),
    }));
  }

  async one(tenantId: string, documentId: string): Promise<AutomationDocumentFacts | null> {
    const doc = await this.documents.base(tenantId, documentId);
    if (!doc) return null;
    const [schemas, values] = await Promise.all([
      this.schemas.list(tenantId),
      this.documents.values(tenantId, [documentId]),
    ]);
    return factsOf(doc, values, schemas);
  }
}
