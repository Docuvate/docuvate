// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField, ExtractionBlock } from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import type {
  ConfirmedFieldValue,
  LabelFieldDefinitionInput,
  LabelFieldExtractionExample,
  LabelFieldExtractionPort,
  SchemaFieldExtractionResult,
  SchemaFieldMeaning,
  SchemaRankerPlan,
  WorkerPageSize,
} from '../../../shared/domain/ports.js';
import { MlPlanUnavailableError } from '../../../shared/domain/ports.js';
import { isRecord, parseOptionalNumber, parseString } from '../../../shared/domain/row-parse.js';
import { workerSecret } from '../../../shared/infrastructure/crypto/runtime-secrets.js';
import { workerApiUrl } from '../../../shared/infrastructure/worker/worker-api-path.js';
import {
  parseWorkerRetryAfterSeconds,
  WorkerExtractCapacityCoordinator,
} from '../../extraction/infrastructure/worker-extract-capacity.coordinator.js';

function parseExtractedFields(raw: unknown): ExtractedField[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const out: ExtractedField[] = [];
  for (const item of raw) {
    if (!isRecord(item)) {
      continue;
    }
    const key = parseString(item.key);
    const value = parseString(item.value);
    if (!key) {
      continue;
    }
    const confidence = parseOptionalNumber(item.confidence);
    out.push(confidence === null ? { key, value } : { key, value, confidence });
  }
  return out;
}

function parseSchemaFields(raw: unknown): SchemaFieldExtractionResult[] {
  if (!isRecord(raw) || !Array.isArray(raw.fields)) {
    return [];
  }
  const out: SchemaFieldExtractionResult[] = [];
  for (const item of raw.fields) {
    if (!isRecord(item)) continue;
    const key = parseString(item.key);
    if (!key) continue;
    const confidence = parseOptionalNumber(item.confidence);
    const result: SchemaFieldExtractionResult = {
      key,
      value: parseString(item.value),
      confidence: confidence ?? 0,
      abstained: item.abstained === true,
    };
    const decision = item.decision;
    if (decision === 'accept' || decision === 'review' || decision === 'none') {
      result.decision = decision;
    }
    const bbox = Array.isArray(item.bbox) ? item.bbox.map((v) => parseOptionalNumber(v)) : [];
    const page = parseOptionalNumber(item.page);
    const [x0, y0, x1, y1] = bbox;
    if (page !== null && page >= 1 && x0 != null && y0 != null && x1 != null && y1 != null) {
      result.page = page;
      result.bbox = [x0, y0, x1, y1];
    }
    out.push(result);
  }
  return out;
}

function blocksPayload(blocks: ExtractionBlock[]) {
  return blocks.map((b) => ({
    page: b.page,
    x: b.x,
    y: b.y,
    width: b.width,
    height: b.height,
    text: b.text,
  }));
}

@Injectable()
export class HttpLabelFieldExtractionAdapter implements LabelFieldExtractionPort {
  constructor(private readonly extractCapacity: WorkerExtractCapacityCoordinator) {}

  private workerHeaders(): Record<string, string> {
    const secret = workerSecret();
    return {
      'Content-Type': 'application/json',
      'X-Worker-Secret': secret,
    };
  }

  private workerUrl(): string {
    return process.env['WORKER_URL'] ?? 'http://localhost:8000';
  }

  async extractLabelFields(
    text: string,
    tagName: string,
    fields: LabelFieldDefinitionInput[],
    options?: { examples?: LabelFieldExtractionExample[] }
  ): Promise<ExtractedField[]> {
    const examples = options?.examples ?? [];
    return this.extractCapacity.runWithSlot(async () => {
      const response = await fetch(workerApiUrl(this.workerUrl(), '/extract/label-fields'), {
        method: 'POST',
        headers: this.workerHeaders(),
        body: JSON.stringify({
          text,
          tag_name: tagName,
          fields: fields.map((f) => ({
            key: f.key,
            label: f.label,
            field_type: f.fieldType,
          })),
          examples: examples.map((example) => ({
            field_key: example.fieldKey,
            value: example.value,
            label_tag_ids: example.labelTagIds,
            label: example.label ?? '',
            field_type: example.fieldType ?? 'text',
          })),
        }),
      });

      if (response.status === 503) {
        this.extractCapacity.onWorkerPressure503(
          parseWorkerRetryAfterSeconds(response.headers.get('retry-after'))
        );
      }
      if (!response.ok) {
        throw new Error(`Worker label-field extraction failed: ${String(response.status)}`);
      }

      const raw: unknown = await response.json();
      if (!isRecord(raw)) {
        return [];
      }
      return parseExtractedFields(raw.fields);
    });
  }

  async extractSchemaFields(
    blocks: ExtractionBlock[],
    fields: (LabelFieldDefinitionInput & Partial<SchemaFieldMeaning>)[],
    confirmed: ConfirmedFieldValue[],
    options?: { plan: SchemaRankerPlan; pages: WorkerPageSize[] }
  ): Promise<SchemaFieldExtractionResult[] | null> {
    return this.extractCapacity.runWithSlot(async () => {
      const response = await fetch(workerApiUrl(this.workerUrl(), '/extract/schema-fields'), {
        method: 'POST',
        headers: this.workerHeaders(),
        body: JSON.stringify({
          blocks: blocksPayload(blocks),
          fields: fields.map((f) => ({
            key: f.key,
            label: f.label,
            fieldType: f.fieldType,
            description: f.description ?? '',
            positiveExamples: f.positiveExamples ?? [],
            negativeExamples: f.negativeExamples ?? [],
          })),
          confirmed: confirmed.map((c) => ({
            fieldKey: c.fieldKey,
            value: c.value,
            blocks: blocksPayload(c.blocks),
            ...(c.position ? { position: c.position, pages: c.pages ?? [] } : {}),
          })),
          ...(options ? { mlPlan: options.plan, pages: options.pages } : {}),
        }),
      });
      // An older worker without the endpoint: the caller falls back to label search.
      if (response.status === 404) {
        if (options) throw new MlPlanUnavailableError('the worker does not offer ranking plans');
        return null;
      }
      if (response.status === 409 && options) {
        const body: unknown = await response.json().catch(() => null);
        const detail = isRecord(body) && isRecord(body.detail) ? body.detail : {};
        throw new MlPlanUnavailableError(parseString(detail.reason) || 'plan unavailable');
      }
      if (response.status === 503) {
        this.extractCapacity.onWorkerPressure503(
          parseWorkerRetryAfterSeconds(response.headers.get('retry-after'))
        );
      }
      if (!response.ok) {
        throw new Error(`Worker schema-field extraction failed: ${String(response.status)}`);
      }
      return parseSchemaFields(await response.json());
    });
  }
}
