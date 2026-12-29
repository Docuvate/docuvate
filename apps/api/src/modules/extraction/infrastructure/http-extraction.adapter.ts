// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DocumentRepresentationDto,
  EInvoiceDto,
  ExtractedFactDto,
  ExtractedField,
  ExtractionBlock,
  ExtractionImageIngestDto,
  ExtractionResult,
  LayoutIrBlock,
  LayoutIrDocument,
  LayoutIrPage,
  RepresentationUnitDto,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import type {
  ExtractionCompareItem,
  ExtractionExtractOptions,
  ExtractionPort,
  ExtractionWorkerPayload,
} from '../../../shared/domain/ports.js';
import { isRecord, parseOptionalString, parseString } from '../../../shared/domain/row-parse.js';
import { stripNulDeep } from '../../../shared/domain/strip-nul.js';
import { workerApiUrl } from '../../../shared/infrastructure/worker/worker-api-path.js';
import {
  fetchWorkerJson,
  withoutAnswerLimit,
  workerCompareTimeoutMs,
  workerExtractTimeoutMs,
} from '../../../shared/infrastructure/worker/worker-fetch.js';
import { workerRequestHeaders } from '../../../shared/infrastructure/worker/worker-request-headers.js';
import { parseExtractedFacts } from '../../exact-facts/infrastructure/parse-extracted-facts.js';
import { extractionWorkerFetchTimeoutMs } from '../domain/extraction-deadline.config.js';
import { ExtractionFailure } from '../domain/extraction-failure.js';
import {
  extractionFailureFromWorkerResponse,
  parseWorkerExtractErrorBody,
  type WorkerExtractErrorBody,
} from '../domain/extraction-worker-errors.js';
import {
  parseWorkerRetryAfterSeconds,
  WorkerExtractCapacityCoordinator,
} from './worker-extract-capacity.coordinator.js';

function isExtractedField(value: unknown): value is ExtractedField {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value.key === 'string' && typeof value.value === 'string';
}

function parseExtractedFields(value: unknown): ExtractedField[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const fields: ExtractedField[] = [];
  for (const item of value) {
    if (isExtractedField(item)) {
      fields.push(item);
    }
  }
  return fields;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseExtractionBlock(value: unknown): ExtractionBlock | null {
  if (!isRecord(value) || typeof value.text !== 'string') {
    return null;
  }
  const page = finiteNumber(value.page);
  const x = finiteNumber(value.x);
  const y = finiteNumber(value.y);
  const width = finiteNumber(value.width);
  const height = finiteNumber(value.height);
  if (page === null || x === null || y === null || width === null || height === null) {
    return null;
  }
  if (!Number.isInteger(page) || page < 1) {
    return null;
  }
  const block: ExtractionBlock = { page, x, y, width, height, text: value.text };
  const blockIndex = finiteNumber(value.blockIndex) ?? finiteNumber(value.block_index);
  if (blockIndex !== null && Number.isInteger(blockIndex) && blockIndex >= 0) {
    block.blockIndex = blockIndex;
  }
  return block;
}

function parsePageTransforms(
  value: unknown
): { page: number; rotationQuarterTurns: 0 | 1 | 2 | 3 }[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const out: { page: number; rotationQuarterTurns: 0 | 1 | 2 | 3 }[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const page = Number(item.page);
    const turnsRaw = item.rotationQuarterTurns ?? item.rotation_quarter_turns;
    const turns = Number(turnsRaw);
    if (!Number.isInteger(page) || page < 1) continue;
    if (turns !== 0 && turns !== 1 && turns !== 2 && turns !== 3) continue;
    if (turns === 0) continue;
    out.push({ page, rotationQuarterTurns: turns });
  }
  return out.length > 0 ? out : undefined;
}

/** Worker OCR/text-layer blocks (page-relative boxes) — persisted for text view and click-linking. */
function parseExtractionBlocks(value: unknown): ExtractionBlock[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const blocks: ExtractionBlock[] = [];
  for (const item of value) {
    const block = parseExtractionBlock(item);
    if (block) {
      blocks.push(block);
    }
  }
  return blocks;
}

function parseFieldSuggestions(
  value: unknown
): { key: string; value: string; confidence?: number }[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const out: { key: string; value: string; confidence?: number }[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }
    const key = parseString(item.key).trim();
    const fieldValue = parseString(item.value);
    if (!key) {
      continue;
    }
    const suggestion: { key: string; value: string; confidence?: number } = {
      key,
      value: fieldValue,
    };
    if (typeof item.confidence === 'number' && Number.isFinite(item.confidence)) {
      suggestion.confidence = item.confidence;
    }
    out.push(suggestion);
  }
  return out.length > 0 ? out : undefined;
}

function isLayoutIrBlock(value: unknown): value is LayoutIrBlock {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.page === 'number' &&
    typeof value.x === 'number' &&
    typeof value.y === 'number' &&
    typeof value.width === 'number' &&
    typeof value.height === 'number' &&
    typeof value.text === 'string'
  );
}

function isLayoutIrPage(value: unknown): value is LayoutIrPage {
  if (!isRecord(value)) {
    return false;
  }
  if (
    typeof value.page !== 'number' ||
    typeof value.widthPt !== 'number' ||
    typeof value.heightPt !== 'number' ||
    !Array.isArray(value.blocks)
  ) {
    return false;
  }
  for (const block of value.blocks) {
    if (!isLayoutIrBlock(block)) {
      return false;
    }
  }
  return true;
}

function parseWorkerLayoutIr(value: unknown): LayoutIrDocument | undefined {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.pages)) {
    return undefined;
  }
  const pages: LayoutIrPage[] = [];
  for (const page of value.pages) {
    if (!isLayoutIrPage(page)) {
      return undefined;
    }
    pages.push(page);
  }
  return { version: 1, pages };
}

function parseRepresentationUnit(value: unknown): RepresentationUnitDto | null {
  if (!isRecord(value)) {
    return null;
  }
  const unitIndex = Number(value.unitIndex);
  const kind = parseString(value.kind);
  const text = parseString(value.text);
  const vectorScale = Number(value.vectorScale);
  const vectorInt8Base64 = parseString(value.vectorInt8Base64);
  const binaryCodeBase64 = parseString(value.binaryCodeBase64);
  if (
    !Number.isFinite(unitIndex) ||
    !kind ||
    !text ||
    !Number.isFinite(vectorScale) ||
    !vectorInt8Base64 ||
    !binaryCodeBase64
  ) {
    return null;
  }
  return {
    unitIndex,
    kind,
    text,
    page: typeof value.page === 'number' ? value.page : null,
    x: typeof value.x === 'number' ? value.x : null,
    y: typeof value.y === 'number' ? value.y : null,
    width: typeof value.width === 'number' ? value.width : null,
    height: typeof value.height === 'number' ? value.height : null,
    charStart: typeof value.charStart === 'number' ? value.charStart : null,
    charEnd: typeof value.charEnd === 'number' ? value.charEnd : null,
    vectorScale,
    vectorInt8Base64,
    binaryCodeBase64,
  };
}

function parseDocumentRepresentation(value: unknown): DocumentRepresentationDto | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const encoderId = parseString(value.encoderId);
  const encoderRevision = parseString(value.encoderRevision);
  const representationVersion = Number(value.representationVersion);
  const documentMeanScale = Number(value.documentMeanScale);
  const documentMeanInt8Base64 = parseString(value.documentMeanInt8Base64);
  const documentMaxScale = Number(value.documentMaxScale);
  const documentMaxInt8Base64 = parseString(value.documentMaxInt8Base64);
  if (
    !encoderId ||
    !encoderRevision ||
    !Number.isFinite(representationVersion) ||
    !Number.isFinite(documentMeanScale) ||
    !documentMeanInt8Base64 ||
    !Number.isFinite(documentMaxScale) ||
    !documentMaxInt8Base64
  ) {
    return undefined;
  }
  const units: RepresentationUnitDto[] = [];
  if (Array.isArray(value.units)) {
    for (const item of value.units) {
      const parsed = parseRepresentationUnit(item);
      if (parsed) {
        units.push(parsed);
      }
    }
  }
  return {
    encoderId,
    encoderRevision,
    representationVersion,
    units,
    documentMeanScale,
    documentMeanInt8Base64,
    documentMaxScale,
    documentMaxInt8Base64,
  };
}

function parsePreviewPdfBase64(value: unknown): Buffer | null {
  if (!isRecord(value)) {
    return null;
  }
  const raw = parseOptionalString(value.previewPdfBase64)?.trim();
  if (!raw) {
    return null;
  }
  return Buffer.from(raw, 'base64');
}

function parseExtractionImages(value: unknown): ExtractionImageIngestDto[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const out: ExtractionImageIngestDto[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }
    const page = Number(item.page);
    const x = Number(item.x);
    const y = Number(item.y);
    const width = Number(item.width);
    const height = Number(item.height);
    const kindRaw = parseString(item.kind);
    const thumbnailPngBase64 =
      parseOptionalString(item.thumbnailPngBase64)?.trim() ??
      parseOptionalString(item.thumbnail_png_base64)?.trim();
    if (
      !Number.isFinite(page) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      !thumbnailPngBase64
    ) {
      continue;
    }
    const kind = kindRaw === 'figure' ? 'figure' : 'embedded';
    out.push({
      page,
      x,
      y,
      width,
      height,
      kind,
      caption: parseOptionalString(item.caption),
      thumbnailPngBase64,
    });
  }
  return out.length > 0 ? out : undefined;
}

/** The worker validates the invoice; this only guards against an answer of another shape. */
function isEInvoice(value: unknown): value is EInvoiceDto {
  return (
    isRecord(value) &&
    typeof value.number === 'string' &&
    Array.isArray(value.lines) &&
    [value.seller, value.buyer, value.payment, value.totals].every(isRecord)
  );
}

function parseExtractionResultBody(value: unknown): ExtractionResult {
  const row = isRecord(value) ? value : {};
  const text = parseString(row.text);
  const markdown = parseOptionalString(row.markdown)?.trim();
  const images = parseExtractionImages(row.images);
  const layoutIr = parseWorkerLayoutIr(row.layoutIr);
  const fieldSuggestions = parseFieldSuggestions(row.fieldSuggestions);
  const documentRepresentation = parseDocumentRepresentation(row.documentRepresentation);
  const extractedFacts: ExtractedFactDto[] | undefined =
    row.extractedFacts !== undefined ? parseExtractedFacts(row.extractedFacts) : undefined;
  const blocks = parseExtractionBlocks(row.blocks);
  const pageTransforms = parsePageTransforms(row.pageTransforms ?? row.page_transforms);
  const result: ExtractionResult = {
    text,
    fields: parseExtractedFields(row.fields),
    fieldSuggestions,
    eInvoice: isEInvoice(row.eInvoice) ? row.eInvoice : null,
  };
  if (blocks) {
    result.blocks = blocks;
  }
  if (markdown) {
    result.markdown = markdown;
  }
  if (layoutIr) {
    result.layoutIr = layoutIr;
  }
  if (documentRepresentation) {
    result.documentRepresentation = documentRepresentation;
  }
  if (extractedFacts) {
    result.extractedFacts = extractedFacts;
  }
  if (images) {
    result.imageIngest = images;
  }
  if (pageTransforms) {
    result.pageTransforms = pageTransforms;
  }
  return result;
}

interface WorkerEngineListItem {
  id: string;
  label: string;
  description: string;
  available?: boolean;
  arenaEligible?: boolean;
}

function parseEngineListItem(value: unknown): WorkerEngineListItem | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = parseString(value.id).trim();
  const label = parseString(value.label);
  const description = parseString(value.description);
  if (!id) {
    return null;
  }
  const item: WorkerEngineListItem = { id, label, description };
  if (typeof value.available === 'boolean') {
    item.available = value.available;
  }
  if (typeof value.arenaEligible === 'boolean') {
    item.arenaEligible = value.arenaEligible;
  }
  return item;
}

function parseWorkerEnginesResponse(value: unknown): WorkerEngineListItem[] {
  if (!isRecord(value) || !Array.isArray(value.engines)) {
    return [];
  }
  const engines: WorkerEngineListItem[] = [];
  for (const entry of value.engines) {
    const parsed = parseEngineListItem(entry);
    if (parsed) {
      engines.push(parsed);
    }
  }
  return engines;
}

function parseCompareResponse(
  value: unknown,
  fallbackEngines: string[]
): { items: ExtractionCompareItem[]; engines: string[] } {
  if (!isRecord(value)) {
    return { items: [], engines: fallbackEngines };
  }
  const items = Array.isArray(value.items)
    ? value.items.filter((item): item is ExtractionCompareItem => isRecord(item))
    : [];
  const engines = Array.isArray(value.engines)
    ? value.engines.filter((e): e is string => typeof e === 'string')
    : fallbackEngines;
  return { items, engines };
}

@Injectable()
export class HttpExtractionAdapter implements ExtractionPort {
  constructor(private readonly extractCapacity: WorkerExtractCapacityCoordinator) {}

  private workerHeaders(): Record<string, string> {
    return workerRequestHeaders();
  }

  private workerUrl(): string {
    return process.env['WORKER_URL'] ?? 'http://localhost:8000';
  }

  async extract(
    buffer: Buffer,
    mimeType: string,
    options?: ExtractionExtractOptions
  ): Promise<ExtractionWorkerPayload> {
    const url = workerApiUrl(this.workerUrl(), '/extract');
    const body = JSON.stringify({
      mime_type: mimeType,
      content_base64: buffer.toString('base64'),
      engine: options?.engine,
      embeddingDensityState: options?.embeddingDensityState,
      buildExactFactIndex: options?.buildExactFactIndex === true,
    });
    const signal = AbortSignal.timeout(extractionWorkerFetchTimeoutMs(workerExtractTimeoutMs()));
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: this.workerHeaders(),
        body,
        signal,
        ...withoutAnswerLimit,
      });
    } catch (error: unknown) {
      // Single attempt: BullMQ owns retries. A fired timeout signal is the API-side deadline;
      // any other fetch rejection means the worker could not be reached.
      const detail = error instanceof Error ? error.message : String(error);
      throw new ExtractionFailure(signal.aborted ? 'worker_timeout' : 'worker_unreachable', detail);
    }
    if (!response.ok) {
      let errorBody: WorkerExtractErrorBody | null = null;
      try {
        errorBody = parseWorkerExtractErrorBody(await response.json());
      } catch {
        errorBody = null;
      }
      const failure = extractionFailureFromWorkerResponse(response.status, errorBody);
      if (failure.code === 'worker_busy') {
        this.extractCapacity.onWorkerPressure503(
          parseWorkerRetryAfterSeconds(response.headers.get('retry-after'))
        );
      }
      throw failure;
    }
    let data: unknown;
    try {
      data = stripNulDeep(await response.json());
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new ExtractionFailure(signal.aborted ? 'worker_timeout' : 'worker_error', detail);
    }
    return {
      result: parseExtractionResultBody(data),
      previewPdf: parsePreviewPdfBase64(data),
    };
  }

  async listEngines(): Promise<WorkerEngineListItem[]> {
    const response = await fetch(workerApiUrl(this.workerUrl(), '/extract/engines'), {
      headers: this.workerHeaders(),
    });
    if (!response.ok) {
      throw new Error(`Worker engines list failed: ${String(response.status)}`);
    }
    const data: unknown = await response.json();
    return parseWorkerEnginesResponse(data);
  }

  async compare(
    buffer: Buffer,
    mimeType: string,
    engines: string[],
    maxPages?: number | null
  ): Promise<{ items: ExtractionCompareItem[]; engines: string[] }> {
    const data: unknown = await fetchWorkerJson(
      workerApiUrl(this.workerUrl(), '/extract/compare'),
      {
        method: 'POST',
        headers: this.workerHeaders(),
        body: JSON.stringify({
          mime_type: mimeType,
          content_base64: buffer.toString('base64'),
          engines,
          max_pages: maxPages ?? 3,
        }),
      },
      workerCompareTimeoutMs()
    );
    return parseCompareResponse(data, engines);
  }
}
