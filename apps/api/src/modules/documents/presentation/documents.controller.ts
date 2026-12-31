// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionCompareResponse, LayoutIrDocument } from '@docuvate/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Ip,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOkResponse } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { auditActor } from '../../../shared/infrastructure/audit/audit-context.js';
import {
  AuthGuard,
  type AuthSession,
  AuthSubject,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  DocumentBulkRequestDto,
  DuplicateStackKeepVersionRequestDto,
  DuplicateStackNotDuplicateRequestDto,
  DuplicateStackSetPrimaryRequestDto,
  ExtractionArenaRatingRequestDto,
  ExtractionCompareRequestDto,
  OkResponseDto,
} from '../../../shared/presentation/dtos/common.dto.js';
import {
  DocumentListQueryDto,
  DocumentListResponseDto,
  DocumentResponseDto,
  DocumentTagSuggestionsBatchRequestDto,
  DocumentTagSuggestionsBatchResponseDto,
  ExportDocumentFieldValuesQueryDto,
  MoveDocumentsRequestDto,
  MoveDocumentsResponseDto,
  UpdateDocumentRequestDto,
} from '../../../shared/presentation/dtos/documents.dto.js';
import { EInvoiceResponseDto } from '../../../shared/presentation/dtos/e-invoice.dto.js';
import {
  LayoutCompareMetricsResponseDto,
  LayoutComparePageResponseDto,
  LayoutCompareSummaryResponseDto,
  LayoutHtmlResponseDto,
  LayoutIrDocumentDto,
  LayoutTypstResponseDto,
} from '../../../shared/presentation/dtos/layout-ir.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import {
  DismissDuplicateCandidateUseCase,
  ListDuplicateCandidatesUseCase,
} from '../../duplicates/application/duplicate-query.use-cases.js';
import {
  ConfirmDuplicateVersionUseCase,
  GetDuplicateStackUseCase,
  ReleaseDuplicateStackMemberUseCase,
  RestoreDuplicateStackPairUseCase,
  SetDuplicateStackPrimaryUseCase,
} from '../../duplicates/application/duplicate-stack.use-cases.js';
import { ResolveFeatureFlagsUseCase } from '../../feature-flags/application/resolve-feature-flags.use-case.js';
import { LoadDocumentLabelSuggestionsUseCase } from '../../labels/application/load-document-labels.use-case.js';
import { RefreshEmbeddingSuggestionsUseCase } from '../../labels/application/refresh-embedding-suggestions.use-case.js';
import { ListRecognizedFieldAttemptsUseCase } from '../../recognized-fields/application/list-recognized-field-attempts.use-case.js';
import { RecordExtractionArenaRatingUseCase } from '../../settings/application/settings.use-cases.js';
import { toTagSuggestionDto } from '../../taxonomy/presentation/taxonomy.mapper.js';
import { ApplyArenaWinnerExtractionUseCase } from '../application/apply-arena-winner-extraction.use-case.js';
import { BatchDocumentTagSuggestionsUseCase } from '../application/batch-document-tag-suggestions.use-case.js';
import { BulkDocumentsUseCase } from '../application/bulk-documents.use-case.js';
import { CompareDocumentExtractionUseCase } from '../application/compare-extraction.use-case.js';
import { DeleteDocumentUseCase } from '../application/delete-document.use-case.js';
import { ExportDocumentFieldValuesUseCase } from '../application/export-document-field-values.use-case.js';
import { GetDocumentUseCase } from '../application/get-document.use-case.js';
import { GetDocumentContentUseCase } from '../application/get-document-content.use-case.js';
import { GetDocumentEInvoiceUseCase } from '../application/get-document-e-invoice.use-case.js';
import { GetDocumentExtractionImageThumbnailUseCase } from '../application/get-document-extraction-image-thumbnail.use-case.js';
import { GetDocumentLayoutCompareMetricsUseCase } from '../application/get-document-layout-compare-metrics.use-case.js';
import { GetDocumentLayoutComparePageUseCase } from '../application/get-document-layout-compare-page.use-case.js';
import { GetDocumentLayoutCompareSummaryUseCase } from '../application/get-document-layout-compare-summary.use-case.js';
import { GetDocumentLayoutHtmlUseCase } from '../application/get-document-layout-html.use-case.js';
import { GetDocumentLayoutIrUseCase } from '../application/get-document-layout-ir.use-case.js';
import { GetDocumentLayoutTypstUseCase } from '../application/get-document-layout-typst.use-case.js';
import { GetDocumentPreviewUseCase } from '../application/get-document-preview.use-case.js';
import { ListDocumentsUseCase } from '../application/list-documents.use-case.js';
import { MoveDocumentsUseCase } from '../application/move-documents.use-case.js';
import { RequeueDocumentExtractionUseCase } from '../application/requeue-document-extraction.use-case.js';
import { UpdateDocumentUseCase } from '../application/update-document.use-case.js';
import { UploadDocumentUseCase } from '../application/upload-document.use-case.js';
import { PgInstallationUserCountReader } from '../infrastructure/pg-installation-user-count.reader.js';
import { toDocumentBulkRequest, toDocumentDto, toDocumentListResponse } from './document.mapper.js';
import { parseDocumentListQuery } from './document-list-query.js';
import { originalFileHeaders } from './original-file-headers.js';
import { throwTagSuggestionsGetNotAllowed } from './tag-suggestions-get-not-allowed.js';

@ApiDocuvateController('documents')
@Controller('documents')
@UseGuards(AuthGuard)
export class DocumentsController {
  constructor(
    private readonly uploadDocument: UploadDocumentUseCase,
    private readonly getDocument: GetDocumentUseCase,
    private readonly listDocuments: ListDocumentsUseCase,
    private readonly exportDocumentFieldValues: ExportDocumentFieldValuesUseCase,
    private readonly installationUserCount: PgInstallationUserCountReader,
    private readonly batchDocumentTagSuggestions: BatchDocumentTagSuggestionsUseCase,
    private readonly updateDocument: UpdateDocumentUseCase,
    private readonly deleteDocument: DeleteDocumentUseCase,
    private readonly bulkDocuments: BulkDocumentsUseCase,
    private readonly moveDocuments: MoveDocumentsUseCase,
    private readonly getDocumentContent: GetDocumentContentUseCase,
    private readonly getDocumentPreview: GetDocumentPreviewUseCase,
    private readonly getDocumentExtractionImageThumbnail: GetDocumentExtractionImageThumbnailUseCase,
    private readonly loadSuggestions: LoadDocumentLabelSuggestionsUseCase,
    private readonly refreshEmbeddings: RefreshEmbeddingSuggestionsUseCase,
    private readonly listDuplicateCandidates: ListDuplicateCandidatesUseCase,
    private readonly dismissDuplicateCandidate: DismissDuplicateCandidateUseCase,
    private readonly compareExtraction: CompareDocumentExtractionUseCase,
    private readonly applyArenaWinner: ApplyArenaWinnerExtractionUseCase,
    private readonly requeueExtraction: RequeueDocumentExtractionUseCase,
    private readonly getDocumentEInvoice: GetDocumentEInvoiceUseCase,
    private readonly getDocumentLayoutIr: GetDocumentLayoutIrUseCase,
    private readonly getDocumentLayoutHtml: GetDocumentLayoutHtmlUseCase,
    private readonly getDocumentLayoutTypst: GetDocumentLayoutTypstUseCase,
    private readonly getDocumentLayoutCompareSummary: GetDocumentLayoutCompareSummaryUseCase,
    private readonly getDocumentLayoutCompareMetrics: GetDocumentLayoutCompareMetricsUseCase,
    private readonly getDocumentLayoutComparePage: GetDocumentLayoutComparePageUseCase,
    private readonly recordArenaRating: RecordExtractionArenaRatingUseCase,
    private readonly getDuplicateStack: GetDuplicateStackUseCase,
    private readonly setDuplicateStackPrimary: SetDuplicateStackPrimaryUseCase,
    private readonly confirmDuplicateVersion: ConfirmDuplicateVersionUseCase,
    private readonly releaseDuplicateStackMember: ReleaseDuplicateStackMemberUseCase,
    private readonly restoreDuplicateStackPair: RestoreDuplicateStackPairUseCase,
    private readonly resolveFeatureFlags: ResolveFeatureFlagsUseCase,
    private readonly listRecognizedFieldAttempts: ListRecognizedFieldAttemptsUseCase
  ) {}

  private async documentResponse(
    id: string,
    userId: string,
    doc: Awaited<ReturnType<GetDocumentUseCase['execute']>>,
    suggestions: Awaited<ReturnType<LoadDocumentLabelSuggestionsUseCase['execute']>>,
    duplicateCandidateCount?: number
  ) {
    const attempts = await this.listRecognizedFieldAttempts.execute(id, userId);
    return toDocumentDto(doc, suggestions, duplicateCandidateCount, undefined, attempts);
  }

  @Get()
  @ApiDocuvateRoute({
    operationId: 'listDocuments',
    summary: 'List or search documents (ABAC filtered)',
  })
  async list(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Query() query: DocumentListQueryDto
  ): Promise<DocumentListResponseDto> {
    const filters = parseDocumentListQuery(query);
    const page = await this.listDocuments.execute(session.user.id, subject, filters);
    const userCount = await this.installationUserCount.countActiveUsers();
    const libraryUi = { showDocumentOwnerLine: userCount > 1 };
    if (!filters.includeTagSuggestions) {
      return toDocumentListResponse(page, libraryUi);
    }
    const items = await Promise.all(
      page.items.map(async ({ entity, duplicateCandidateCount, duplicateStack }) => {
        const suggestions = await this.loadSuggestions.execute(entity.id, session.user.id);
        return toDocumentDto(entity, suggestions, duplicateCandidateCount, duplicateStack);
      })
    );
    return {
      items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
      total: page.total,
      libraryUi,
    };
  }

  @Get('export')
  @ApiDocuvateRoute({
    operationId: 'exportDocumentFieldValues',
    summary: 'Export field values for the current library filter (or selected ids) as CSV or JSON',
  })
  async exportFieldValues(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Query() query: ExportDocumentFieldValuesQueryDto,
    @Res({ passthrough: false }) reply: FastifyReply
  ): Promise<void> {
    const filters = parseDocumentListQuery(query);
    delete filters.limit;
    delete filters.cursor;
    const ids = query.ids
      ? query.ids
          .split(',')
          .map((part) => part.trim())
          .filter((part) => part.length > 0)
      : undefined;
    const result = await this.exportDocumentFieldValues.execute(
      session.user.id,
      subject,
      query.format,
      filters,
      ids
    );
    reply
      .header('Content-Type', result.contentType)
      .header(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(result.filename)}"`
      )
      .send(result.body);
  }

  @Get('tag-suggestions')
  @HttpCode(405)
  @ApiDocuvateRoute({
    operationId: 'tagSuggestionsGetNotAllowed',
    summary: 'Tag suggestions batch endpoint does not support GET',
  })
  tagSuggestionsGetNotAllowed(@Res({ passthrough: true }) reply: FastifyReply): never {
    return throwTagSuggestionsGetNotAllowed(reply);
  }

  @Post('tag-suggestions')
  @ApiDocuvateRoute({
    operationId: 'batchDocumentTagSuggestions',
    summary: 'Load open tag suggestions for multiple documents (batch)',
  })
  @ApiOkResponse({ type: DocumentTagSuggestionsBatchResponseDto })
  async batchTagSuggestions(
    @Session() session: AuthSession,
    @Body() body: DocumentTagSuggestionsBatchRequestDto
  ): Promise<DocumentTagSuggestionsBatchResponseDto> {
    const byDocument = await this.batchDocumentTagSuggestions.execute(
      session.user.id,
      body.documentIds
    );
    const items = [...byDocument.entries()].map(([documentId, suggestions]) => ({
      documentId,
      suggestions: suggestions.map(toTagSuggestionDto),
    }));
    return { items };
  }

  @Post('bulk')
  @ApiDocuvateRoute({ operationId: 'bulk', summary: 'bulk' })
  async bulk(
    @Session() session: AuthSession,
    @Body() body: DocumentBulkRequestDto,
    @Ip() ip: string
  ) {
    return this.bulkDocuments.execute(
      session.user.id,
      toDocumentBulkRequest(body),
      auditActor(session, ip)
    );
  }

  @Post('move')
  @ApiDocuvateRoute({ operationId: 'moveDocuments', summary: 'Move documents to a folder' })
  @ApiOkResponse({ type: MoveDocumentsResponseDto })
  async move(
    @Session() session: AuthSession,
    @Body() body: MoveDocumentsRequestDto
  ): Promise<MoveDocumentsResponseDto> {
    return this.moveDocuments.execute(session.user.id, body);
  }

  @Get(':id/e-invoice')
  @ApiDocuvateRoute({
    operationId: 'getDocumentEInvoice',
    summary: 'Structured data of an e-invoice (ZUGFeRD, Factur-X, XRechnung)',
  })
  @ApiOkResponse({ type: EInvoiceResponseDto })
  async eInvoice(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<EInvoiceResponseDto> {
    return this.getDocumentEInvoice.execute(id, session.user.id, subject);
  }

  @Get(':id/layout-ir')
  @ApiDocuvateRoute({
    operationId: 'getDocumentLayoutIr',
    summary: 'Layout IR for document re-render',
  })
  @ApiOkResponse({ type: LayoutIrDocumentDto })
  async layoutIr(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string
  ): Promise<LayoutIrDocumentDto & LayoutIrDocument> {
    return this.getDocumentLayoutIr.execute(id, session.user.id, subject);
  }

  @Get(':id/layout-html')
  @ApiDocuvateRoute({ operationId: 'getDocumentLayoutHtml', summary: 'Rendered layout HTML' })
  @ApiOkResponse({ type: LayoutHtmlResponseDto })
  async layoutHtml(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string
  ): Promise<LayoutHtmlResponseDto> {
    const result = await this.getDocumentLayoutHtml.execute(id, session.user.id, subject);
    return {
      html: result.html,
      reconstructionReliable: result.reconstructionReliable,
      unreliableReason: result.unreliableReason,
    };
  }

  @Get(':id/layout-typst')
  @ApiDocuvateRoute({
    operationId: 'getDocumentLayoutTypst',
    summary: 'Typst source for layout export',
  })
  @ApiOkResponse({ type: LayoutTypstResponseDto })
  async layoutTypst(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Query('mode') mode: 'exakt' | 'semantisch' | undefined
  ): Promise<LayoutTypstResponseDto> {
    const exportMode = mode === 'semantisch' ? 'semantisch' : 'exakt';
    const result = await this.getDocumentLayoutTypst.execute(
      id,
      session.user.id,
      subject,
      exportMode
    );
    return {
      typst: result.typst,
      exportMode: result.exportMode,
      reconstructionReliable: result.reconstructionReliable,
      unreliableReason: result.unreliableReason,
    };
  }

  @Get(':id/layout-compare/summary')
  @ApiDocuvateRoute({
    operationId: 'getDocumentLayoutCompareSummary',
    summary: 'SSIM category and page count for layout reconstruction compare',
  })
  @ApiOkResponse({ type: LayoutCompareSummaryResponseDto })
  async layoutCompareSummary(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string
  ): Promise<LayoutCompareSummaryResponseDto> {
    await this.resolveFeatureFlags.assertEnabled(session.user.id, 'layoutReconstructionCompare');
    return this.getDocumentLayoutCompareSummary.execute(id, session.user.id, subject);
  }

  @Get(':id/layout-compare/metrics')
  @ApiDocuvateRoute({
    operationId: 'getDocumentLayoutCompareMetrics',
    summary: 'Per-page SSIM metrics for layout reconstruction compare',
  })
  @ApiOkResponse({ type: LayoutCompareMetricsResponseDto })
  async layoutCompareMetrics(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ): Promise<LayoutCompareMetricsResponseDto> {
    await this.resolveFeatureFlags.assertEnabled(session.user.id, 'layoutReconstructionCompare');
    const fromPage = from !== undefined ? Number.parseInt(from, 10) : undefined;
    const toPage = to !== undefined ? Number.parseInt(to, 10) : undefined;
    return this.getDocumentLayoutCompareMetrics.execute(
      id,
      session.user.id,
      subject,
      fromPage,
      toPage
    );
  }

  @Get(':id/layout-compare/pages/:page')
  @ApiDocuvateRoute({
    operationId: 'getDocumentLayoutComparePage',
    summary: 'Raster compare payload for one layout reconstruction page',
  })
  @ApiOkResponse({ type: LayoutComparePageResponseDto })
  async layoutComparePage(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Param('page') page: string,
    @Query('heatmap') heatmap?: string
  ): Promise<LayoutComparePageResponseDto> {
    await this.resolveFeatureFlags.assertEnabled(session.user.id, 'layoutReconstructionCompare');
    const pageNumber = Number.parseInt(page, 10);
    const includeHeatmap = heatmap !== '0' && heatmap !== 'false';
    return this.getDocumentLayoutComparePage.execute(
      id,
      session.user.id,
      subject,
      pageNumber,
      includeHeatmap
    );
  }

  @Get(':id/extraction-images/:imageId/thumbnail')
  @ApiDocuvateRoute({
    operationId: 'documentExtractionImageThumbnail',
    summary: 'Thumbnail for an extracted document image',
  })
  async extractionImageThumbnail(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Param('imageId') imageId: string,
    @Res({ passthrough: false }) reply: FastifyReply
  ) {
    const { buffer } = await this.getDocumentExtractionImageThumbnail.execute(
      id,
      imageId,
      session.user.id,
      subject
    );
    void reply
      .header('Content-Type', 'image/png')
      .header('Cache-Control', 'private, max-age=3600')
      .send(buffer);
  }

  @Get(':id/preview')
  @ApiDocuvateRoute({ operationId: 'documentPreview', summary: 'PDF preview for office uploads' })
  async preview(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Res({ passthrough: false }) reply: FastifyReply
  ) {
    const { buffer, filename } = await this.getDocumentPreview.execute(
      id,
      session.user.id,
      subject
    );
    void reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`)
      .send(buffer);
  }

  @Get(':id/content')
  @ApiDocuvateRoute({ operationId: 'content', summary: 'content' })
  async content(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string,
    @Query('download') download: string | undefined,
    @Res({ passthrough: false }) reply: FastifyReply
  ) {
    const { buffer, mimeType, filename } = await this.getDocumentContent.execute(
      id,
      session.user.id,
      subject
    );
    void reply
      .headers(originalFileHeaders(mimeType, filename, download === '1' || download === 'true'))
      .send(buffer);
  }

  @Post(':id/tag-suggestions/refresh')
  @ApiDocuvateRoute({ operationId: 'refreshSuggestions', summary: 'refreshSuggestions' })
  async refreshSuggestions(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id') id: string
  ) {
    await this.refreshEmbeddings.execute(id, session.user.id);
    const doc = await this.getDocument.execute(id, session.user.id, subject);
    const suggestions = await this.loadSuggestions.execute(id, session.user.id);
    return toDocumentDto(doc, suggestions);
  }

  @Get(':id/duplicate-candidates')
  @ApiDocuvateRoute({ operationId: 'duplicateCandidates', summary: 'duplicateCandidates' })
  async duplicateCandidates(@Session() session: AuthSession, @Param('id') id: string) {
    const items = await this.listDuplicateCandidates.execute(id, session.user.id);
    return { items };
  }

  @Post(':id/duplicate-candidates/:candidateId/dismiss')
  @ApiDocuvateRoute({ operationId: 'dismissDuplicate', summary: 'dismissDuplicate' })
  async dismissDuplicate(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Param('candidateId') candidateId: string
  ) {
    await this.dismissDuplicateCandidate.execute(id, candidateId, session.user.id);
    return { ok: true };
  }

  @Post(':id/extraction/requeue')
  @ApiDocuvateRoute({ operationId: 'extractionRequeue', summary: 'extractionRequeue' })
  async extractionRequeue(
    @Session() session: AuthSession,
    @Param('id') id: string
  ): Promise<OkResponseDto> {
    await this.requeueExtraction.execute(id, session.user.id);
    return { ok: true };
  }

  @Post(':id/extraction/compare')
  @ApiDocuvateRoute({ operationId: 'extractionCompare', summary: 'extractionCompare' })
  async extractionCompare(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: ExtractionCompareRequestDto
  ): Promise<ExtractionCompareResponse> {
    await this.resolveFeatureFlags.assertEnabled(session.user.id, 'experimentalResearchModels');
    const engines = body.engines?.length ? body.engines : [];
    return this.compareExtraction.execute(id, session.user.id, engines, body.maxPages ?? 3);
  }

  @Post(':id/extraction/arena-rating')
  @ApiDocuvateRoute({ operationId: 'extractionArenaRating', summary: 'extractionArenaRating' })
  async extractionArenaRating(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: ExtractionArenaRatingRequestDto
  ): Promise<OkResponseDto> {
    await this.resolveFeatureFlags.assertEnabled(session.user.id, 'experimentalResearchModels');
    await this.applyArenaWinner.execute(id, session.user.id, body.winnerEngine);
    await this.recordArenaRating.execute(session.user.id, {
      documentId: id,
      winnerEngine: body.winnerEngine,
      comparedEngines: body.comparedEngines,
      rating: body.rating,
      applyAsDefault: body.applyAsDefault,
    });
    return { ok: true };
  }

  @Get(':id/duplicate-stack')
  @ApiDocuvateRoute({ operationId: 'duplicateStack', summary: 'duplicateStack' })
  async duplicateStack(@Session() session: AuthSession, @Param('id') id: string) {
    const stack = await this.getDuplicateStack.execute(id, session.user.id);
    return { stack };
  }

  @Post(':id/duplicate-stack/set-primary')
  @ApiDocuvateRoute({
    operationId: 'duplicateStackSetPrimary',
    summary: 'duplicateStackSetPrimary',
  })
  async duplicateStackSetPrimary(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: DuplicateStackSetPrimaryRequestDto
  ) {
    await this.setDuplicateStackPrimary.execute(body.stackId, body.documentId, session.user.id);
    const stack = await this.getDuplicateStack.execute(id, session.user.id);
    return { stack };
  }

  @Post(':id/duplicate-stack/keep-version')
  @ApiDocuvateRoute({
    operationId: 'duplicateStackKeepVersion',
    summary: 'duplicateStackKeepVersion',
  })
  async duplicateStackKeepVersion(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: DuplicateStackKeepVersionRequestDto
  ) {
    await this.confirmDuplicateVersion.execute(id, body.versionDocumentId, session.user.id);
    const stack = await this.getDuplicateStack.execute(id, session.user.id);
    return { stack };
  }

  @Post(':id/duplicate-stack/not-duplicate')
  @ApiDocuvateRoute({
    operationId: 'duplicateStackNotDuplicate',
    summary: 'duplicateStackNotDuplicate',
  })
  async duplicateStackNotDuplicate(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: DuplicateStackNotDuplicateRequestDto
  ): Promise<OkResponseDto> {
    await this.releaseDuplicateStackMember.execute(id, body.otherDocumentId, session.user.id);
    return { ok: true };
  }

  @Post(':id/duplicate-stack/restore-pair')
  @ApiDocuvateRoute({
    operationId: 'duplicateStackRestorePair',
    summary: 'duplicateStackRestorePair',
  })
  async duplicateStackRestorePair(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: DuplicateStackNotDuplicateRequestDto
  ): Promise<OkResponseDto> {
    await this.restoreDuplicateStackPair.execute(id, body.otherDocumentId, session.user.id);
    return { ok: true };
  }

  @Get(':id')
  @ApiDocuvateRoute({ operationId: 'getDocument', summary: 'Get document (ABAC)' })
  @ApiOkResponse({ type: DocumentResponseDto })
  async getOne(
    @Session() session: AuthSession,
    @AuthSubject() subject: AuthorizationSubject,
    @Param('id', ParseUUIDPipe) id: string
  ) {
    const doc = await this.getDocument.execute(id, session.user.id, subject);
    const suggestions = await this.loadSuggestions.execute(id, session.user.id);
    const duplicateCandidates = await this.listDuplicateCandidates.execute(id, session.user.id);
    return this.documentResponse(id, session.user.id, doc, suggestions, duplicateCandidates.length);
  }

  @Patch(':id')
  @ApiDocuvateRoute({ operationId: 'patch', summary: 'patch' })
  async patch(
    @Session() session: AuthSession,
    @Param('id') id: string,
    @Body() body: UpdateDocumentRequestDto
  ) {
    const { document, fieldCorrectionsRecorded, fieldConfirmationsRecorded } =
      await this.updateDocument.execute(id, session.user.id, body);
    const suggestions = await this.loadSuggestions.execute(id, session.user.id);
    return {
      document: await this.documentResponse(id, session.user.id, document, suggestions),
      fieldCorrectionsRecorded,
      fieldConfirmationsRecorded,
    };
  }

  @Delete(':id')
  @ApiDocuvateRoute({ operationId: 'deleteDocument', summary: 'Delete document' })
  async remove(@Session() session: AuthSession, @Param('id') id: string, @Ip() ip: string) {
    await this.deleteDocument.execute(id, session.user.id, auditActor(session, ip));
    return { ok: true };
  }

  @Post()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiDocuvateRoute({
    operationId: 'createDocument',
    summary: 'Upload document (multipart file field)',
  })
  async upload(
    @Session() session: AuthSession,
    @Req() req: FastifyRequest,
    @Query('folderId') folderId?: string
  ) {
    const file = await req.file();
    if (!file) {
      return { code: 'VALIDATION_ERROR', message: 'No file uploaded' };
    }
    const buffer = await file.toBuffer();
    const doc = await this.uploadDocument.execute({
      userId: session.user.id,
      filename: file.filename,
      mimeType: file.mimetype,
      buffer,
      folderId: folderId ?? null,
    });
    return toDocumentDto(doc);
  }
}
