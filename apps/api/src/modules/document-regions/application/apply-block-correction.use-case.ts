// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import type {
  ApplyBlockCorrectionRequest,
  ApplyBlockCorrectionResponse,
  BlockCorrectionOp,
  DocumentCorrectionDto,
  DocumentRegionBlockDto,
  DocumentRegionDto,
} from '@docuvate/contracts';
import { joinedTokenText, normalizeRect, tokensInsideRect } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  DOCUMENT_REGION_REPOSITORY,
  DOCUMENT_REPOSITORY,
  type DocumentRegionRecord,
  type DocumentRegionRepository,
  type DocumentRepository,
} from '../../../shared/domain/ports.js';
import { layoutTokensFromIr, uniqueBlockIndexes } from '../domain/layout-tokens.js';
import { isUuid } from '../domain/parse-uuid.js';
import { emptyTable } from '../domain/table-grid.js';

const BLOCK_OPS = new Set<BlockCorrectionOp>(['create', 'reanchor', 'remove', 'dismiss']);

function toDto(region: DocumentRegionRecord): DocumentRegionDto {
  return {
    id: region.id,
    documentId: region.documentId,
    page: region.page,
    shape: region.shape,
    role: region.role,
    x0: region.x0,
    y0: region.y0,
    x1: region.x1,
    y1: region.y1,
    irSha256: region.irSha256,
    needsReview: region.needsReview,
    blockIndexes: region.blockIndexes,
    block: region.block,
    table: region.table,
    createdAt: region.createdAt,
  };
}

function describe(
  region: { page: number; x0: number; y0: number; x1: number; y1: number },
  block: Pick<DocumentRegionBlockDto, 'headingLevel'> & {
    blockType: DocumentRegionBlockDto['blockType'] | 'table';
  }
): string {
  const r = (v: number) => v.toFixed(4);
  return JSON.stringify({
    type: block.blockType,
    level: block.headingLevel,
    page: region.page,
    rect: [r(region.x0), r(region.y0), r(region.x1), r(region.y1)],
  });
}

/**
 * Manual structure blocks (headings, text blocks, images). Like field and table corrections they
 * are versioned regions: every change supersedes the previous region and records a correction, so
 * reprocessing never touches them and each change can be traced.
 *
 * Dismissing a recognized object is such a region too (role 'ignore'): the recognition result stays
 * as it is, the region says that this kind of object at this place is wrong.
 */
@Injectable()
export class ApplyBlockCorrectionUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(DOCUMENT_REGION_REPOSITORY) private readonly regions: DocumentRegionRepository,
    private readonly authorization: DocumentAuthorizationService
  ) {}

  async execute(
    documentId: string,
    userId: string,
    subject: AuthorizationSubject,
    body: ApplyBlockCorrectionRequest
  ): Promise<ApplyBlockCorrectionResponse> {
    if (!isUuid(body.id)) {
      throw new ValidationError('documents.correctionIdInvalid');
    }
    if (!BLOCK_OPS.has(body.op)) {
      throw new ValidationError('documents.correctionOpInvalid');
    }
    const doc = await this.documents.findByIdForUser(documentId, userId);
    if (!doc) {
      throw new NotFoundError('Document');
    }
    await this.authorization.assert(subject, 'document:write', doc);

    const existing = body.beforeRegionId
      ? await this.regions.findRegionById(documentId, body.beforeRegionId)
      : null;
    const editable =
      existing?.role === 'block' || (existing?.role === 'ignore' && body.op === 'remove');
    if (body.beforeRegionId && !editable) {
      throw new ValidationError('documents.blockRegionRequired');
    }
    if (existing?.supersededBy) {
      throw new ValidationError('documents.regionSuperseded');
    }
    if ((body.op === 'reanchor' || body.op === 'remove') && !existing) {
      throw new ValidationError('documents.blockRegionRequired');
    }

    const dismiss = body.op === 'dismiss';
    if ((dismiss && (existing || !body.blockType)) || (!dismiss && body.blockType === 'table')) {
      throw new ValidationError('documents.correctionOpInvalid');
    }

    const before = existing?.block ? describe(existing, existing.block) : null;
    let after: DocumentRegionRecord | null = null;
    let afterText: string | null = null;
    if (body.op !== 'remove') {
      const page = body.page ?? existing?.page ?? 1;
      const rect = normalizeRect({
        x0: body.x0 ?? existing?.x0 ?? 0,
        y0: body.y0 ?? existing?.y0 ?? 0,
        x1: body.x1 ?? existing?.x1 ?? 0,
        y1: body.y1 ?? existing?.y1 ?? 0,
      });
      if (!rect) {
        throw new ValidationError('documents.selectionRequired');
      }
      const blockType = body.blockType ?? existing?.block?.blockType ?? 'text';
      const headingLevel =
        blockType === 'heading' ? (body.headingLevel ?? existing?.block?.headingLevel ?? 2) : null;
      afterText = describe({ page, ...rect }, { blockType, headingLevel });
      if (afterText === before) {
        return { noChange: true, correction: null, region: existing ? toDto(existing) : null };
      }
      const snapshot = await this.regions.findLayoutIrSnapshot(documentId, userId);
      const tokens = snapshot
        ? tokensInsideRect(
            layoutTokensFromIr(snapshot.ir).filter((token) => token.page === page),
            rect
          )
        : [];
      after = await this.regions.insertRegion({
        id: randomUUID(),
        documentId,
        page,
        shape: 'rect',
        role: dismiss ? 'ignore' : 'block',
        ...rect,
        // A manual block is valid without a layout IR (e.g. an image on a scan without text).
        irSha256: snapshot?.irSha256 ?? '',
        blockIndexes: uniqueBlockIndexes(tokens),
        boundText: joinedTokenText(tokens),
        ...(blockType === 'table'
          ? { table: emptyTable() }
          : { block: { blockType, headingLevel } }),
      });
    }
    if (existing) {
      await this.regions.supersedeRegion(existing.id, after?.id ?? null);
    }
    await this.regions.insertBlockCorrection({
      id: body.id,
      userId,
      documentId,
      op: body.op,
      beforeRegionId: existing?.id ?? null,
      afterRegionId: after?.id ?? null,
      oldValue: before,
      newValue: afterText,
    });
    const correction: DocumentCorrectionDto = {
      id: body.id,
      documentId,
      kind: 'block',
      status: 'active',
      op: body.op,
      fieldKey: '',
      beforeRegionId: existing?.id ?? null,
      afterRegionId: after?.id ?? null,
      oldValue: before,
      newValue: afterText,
      createdAt: new Date().toISOString(),
    };
    return { noChange: false, correction, region: after ? toDto(after) : null };
  }
}
