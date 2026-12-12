// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AcceptDocumentReviewBatchResponseDto,
  AcceptLabelRecommendationRequest,
  AddLabelRecommendationBlocklistRequest,
  AdminAccessResponse,
  AdminAuthSignInSettingsDto,
  AdminOidcProviderDto,
  AdminUserDto,
  AdminUserListResponse,
  ApplyFieldCorrectionRequest,
  ApplyFieldCorrectionResponse,
  ApplyLabelCorrectionResponse,
  ApplyTableCorrectionRequest,
  ApplyTableCorrectionResponse,
  AuthSignInOptionsDto,
  BanAdminUserRequest,
  ConfirmDocumentFieldResponse,
  ConnectorCatalogResponse,
  ConnectorInstallationDto,
  ConnectorSourceTreeNodeDto,
  CreateAdminOidcProviderRequest,
  CreateConnectorInstallationRequest,
  CreateExtractionSchemaRequest,
  CreateFolderRequest,
  CreateSavedDocumentViewRequest,
  CreateTagRequest,
  DashboardStatisticsDto,
  DataRevisionDto,
  DataViewDto,
  DataViewLayer,
  DismissLabelRecommendationRequest,
  DocumentBulkRequest,
  DocumentDto,
  DocumentLayoutTokensResponse,
  DocumentListQuery,
  DocumentListResponseDto,
  DocumentRegionListResponse,
  DocumentRegionRole,
  DocumentReviewQueueResponseDto,
  DocumentReviewQueueSummaryDto,
  DocumentTagSuggestionsBatchRequestDto,
  DocumentTagSuggestionsBatchResponseDto,
  DuplicateSetDto,
  DuplicateSetListResponse,
  DuplicateStackDto,
  ExtractionArenaRatingRequest,
  ExtractionCompareResponse,
  ExtractionEngineInfo,
  ExtractionSchemaDto,
  FolderDto,
  GlobalSearchResponseDto,
  InviteAdminUserRequest,
  LabelDocumentInventorySummaryResponseDto,
  LabelMapResponseDto,
  LabelRecommendationBlocklistEntryDto,
  LabelRecommendationBlocklistResponse,
  LabelRecommendationListResponse,
  LayoutIrDocument,
  MoveDocumentsRequest,
  MoveDocumentsResponse,
  PaperlessImportDryRunSummaryDto,
  PaperlessImportRunDto,
  PaperlessImportRunErrorDto,
  PaperlessInstallationDto,
  PasswordPolicyDto,
  PublishDataRowsResponse,
  RecognizedFieldDefinitionDto,
  RecognizedFieldFilterValuesPageDto,
  RecognizedFieldFilterValuesQuery,
  RemoteConfigDto,
  ReorderSavedDocumentViewsRequest,
  ReplaceRecognizedFieldsRequest,
  SavedDocumentViewDto,
  SavedDocumentViewListResponse,
  SetAdminUserRoleRequest,
  SftpFetchHostProbeRequest,
  SftpFetchHostProbeResponse,
  SftpIngressAccountDto,
  SftpIngressCreateAccountRequest,
  SftpIngressCreateAccountResponseDto,
  SftpIngressEventDto,
  SftpIngressServerInfoDto,
  TagDto,
  TagSearchPageDto,
  TagSearchQuery,
  UpdateAdminOidcProviderRequest,
  UpdateConnectorInstallationRequest,
  UpdateDocumentRequest,
  UpdateDocumentResponse,
  UpdateExtractionSchemaRequest,
  UpdateFolderRequest,
  UpdateSavedDocumentViewRequest,
  UpdateTagRequest,
  UpdateUserSettingsRequest,
  UpdateWorkspaceMlSettingsRequest,
  UserSettingsDto,
  WorkspaceMlSettingsDto,
} from '@docuvate/contracts';

import i18n from '../i18n';
import { apiBaseUrl } from './apiBaseUrl';
import { isRecord, notifyApiRequestSucceeded, throwApiRequestError } from './apiErrors';
import type {
  LayoutCompareMetrics,
  LayoutComparePagePayload,
  LayoutCompareSummary,
} from './layoutCompare';

const baseURL = apiBaseUrl();

export { apiBaseUrl };

async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const { timeoutMs, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit.headers);
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const signal =
    timeoutMs != null && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : fetchInit.signal;
  const response = await fetch(`${baseURL}${path}`, {
    ...fetchInit,
    credentials: 'include',
    headers,
    signal,
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const body = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, body, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

/**
 * JSON request against the API with the session cookie and the app's error handling.
 * Exported for web extensions through `@docuvate/web/extension`.
 */
export { request as apiRequest };

async function requestNoContent(
  path: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<void> {
  const { timeoutMs, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit.headers);
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const signal =
    timeoutMs != null && timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : fetchInit.signal;
  const response = await fetch(`${baseURL}${path}`, {
    ...fetchInit,
    credentials: 'include',
    headers,
    signal,
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const body = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, body, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
}

function queryString(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') q.set(key, value);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export function documentContentUrl(id: string, download = false): string {
  return `${baseURL}/documents/${id}/content${download ? '?download=1' : ''}`;
}

function documentPreviewUrl(id: string): string {
  return `${baseURL}/documents/${id}/preview`;
}

export async function fetchDocumentPreviewBlob(id: string): Promise<Blob> {
  const response = await fetch(documentPreviewUrl(id), {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(i18n.t('errors.previewLoadFailed'));
  return response.blob();
}

export async function fetchDocumentContentBlob(id: string): Promise<Blob> {
  const response = await fetch(`${baseURL}/documents/${id}/content`, {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(i18n.t('errors.previewLoadFailed'));
  return response.blob();
}

function documentListQueryString(filters: DocumentListQuery): string {
  const fieldFilters = filters.fieldFilters?.filter(
    (entry) => entry.fieldKey.trim() && entry.valueText.trim()
  );
  return queryString({
    q: filters.q,
    status: filters.status,
    tagId: filters.tagId,
    tags: filters.tagIds?.length ? filters.tagIds.join(',') : undefined,
    fieldFilterKey: filters.fieldFilterKey,
    fieldFilterValue: filters.fieldFilterValue,
    fieldFilters:
      fieldFilters && fieldFilters.length > 0 ? JSON.stringify(fieldFilters) : undefined,
    inbox: filters.inbox ? 'true' : undefined,
    folderId: filters.folderId,
    unfiled: filters.unfiled ? 'true' : undefined,
    withoutNonInboxLabel: filters.withoutNonInboxLabel ? 'true' : undefined,
    documentDateFrom: filters.documentDateFrom,
    documentDateTo: filters.documentDateTo,
    sort: filters.sort,
    order: filters.order,
    includeTagSuggestions: filters.includeTagSuggestions ? 'true' : undefined,
    limit: filters.limit != null ? String(filters.limit) : undefined,
    cursor: filters.cursor,
  });
}

export async function listDocumentsPage(
  filters: DocumentListQuery = {}
): Promise<DocumentListResponseDto> {
  const qs = documentListQueryString(filters);
  return request<DocumentListResponseDto>(`/documents${qs}`);
}

export async function fetchDocumentTagSuggestionsBatch(
  documentIds: string[]
): Promise<DocumentTagSuggestionsBatchResponseDto> {
  const body: DocumentTagSuggestionsBatchRequestDto = { documentIds };
  return request<DocumentTagSuggestionsBatchResponseDto>('/documents/tag-suggestions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function listDocuments(filters: DocumentListQuery = {}): Promise<DocumentDto[]> {
  const data = await listDocumentsPage(filters);
  return data.items;
}

export async function exportDocumentFieldValues(
  format: 'csv' | 'json',
  filters: DocumentListQuery = {},
  documentIds?: readonly string[]
): Promise<Blob> {
  const listQs = documentListQueryString({
    ...filters,
    limit: undefined,
    cursor: undefined,
  });
  const params = new URLSearchParams(listQs.startsWith('?') ? listQs.slice(1) : listQs);
  params.set('format', format);
  if (documentIds != null && documentIds.length > 0) {
    params.set('ids', documentIds.join(','));
  }
  const query = params.toString();
  const response = await fetch(`${baseURL}/documents/export?${query}`, {
    method: 'GET',
    credentials: 'include',
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const body = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, body, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
  return response.blob();
}

export async function getDocument(id: string): Promise<DocumentDto> {
  return request<DocumentDto>(`/documents/${id}`);
}

export async function fetchDocumentLayoutIr(documentId: string): Promise<LayoutIrDocument> {
  return request<LayoutIrDocument>(`/documents/${documentId}/layout-ir`);
}

export async function listDocumentLayoutTokens(
  documentId: string,
  page?: number
): Promise<DocumentLayoutTokensResponse> {
  return request<DocumentLayoutTokensResponse>(
    `/documents/${documentId}/layout/tokens${queryString({
      page: page != null ? String(page) : undefined,
    })}`
  );
}

export async function listDocumentRegions(
  documentId: string,
  role?: DocumentRegionRole
): Promise<DocumentRegionListResponse> {
  return request<DocumentRegionListResponse>(
    `/documents/${documentId}/regions${queryString({ role })}`
  );
}

export async function applyDocumentFieldCorrection(
  documentId: string,
  body: ApplyFieldCorrectionRequest
): Promise<ApplyFieldCorrectionResponse | null> {
  const result = await request<ApplyFieldCorrectionResponse | undefined>(
    `/documents/${documentId}/corrections`,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return result ?? null;
}

export async function withdrawDocumentFieldCorrection(
  documentId: string,
  correctionId: string
): Promise<void> {
  await requestNoContent(`/documents/${documentId}/corrections/${correctionId}/withdraw`, {
    method: 'POST',
  });
}

export async function applyDocumentTableCorrection(
  documentId: string,
  body: ApplyTableCorrectionRequest
): Promise<ApplyTableCorrectionResponse | null> {
  const result = await request<ApplyTableCorrectionResponse | undefined>(
    `/documents/${documentId}/table-corrections`,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return result ?? null;
}

export async function withdrawDocumentTableCorrection(
  documentId: string,
  correctionId: string
): Promise<void> {
  await requestNoContent(`/documents/${documentId}/table-corrections/${correctionId}/withdraw`, {
    method: 'POST',
  });
}

export async function listDocumentFieldSuggestionDecisions(
  documentId: string
): Promise<import('@docuvate/contracts').FieldSuggestionDecisionsResponse> {
  return request(`/documents/${documentId}/field-suggestion-decisions`);
}

export async function listDocumentPageTransforms(
  documentId: string
): Promise<import('@docuvate/contracts').DocumentPageTransformsResponse> {
  return request(`/documents/${documentId}/page-transforms`);
}

export async function applyDocumentPageTransform(
  documentId: string,
  page: number,
  body: import('@docuvate/contracts').ApplyPageTransformRequest
): Promise<import('@docuvate/contracts').ApplyPageTransformResponse> {
  return request(`/documents/${documentId}/pages/${String(page)}/transform`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function confirmDocumentField(
  documentId: string,
  fieldKey: string,
  value: string
): Promise<ConfirmDocumentFieldResponse> {
  return request<ConfirmDocumentFieldResponse>(`/documents/${documentId}/field-confirmations`, {
    method: 'POST',
    body: JSON.stringify({ fieldKey, value }),
  });
}

export async function fetchDocumentLayoutHtml(
  documentId: string
): Promise<{ html: string; reconstructionReliable: boolean; unreliableReason?: string | null }> {
  return request(`/documents/${documentId}/layout-html`);
}

type LayoutTypstExportMode = 'exakt' | 'semantisch';

export async function fetchDocumentLayoutTypst(
  documentId: string,
  mode: LayoutTypstExportMode = 'exakt'
): Promise<{
  typst: string;
  exportMode: LayoutTypstExportMode;
  reconstructionReliable: boolean;
  unreliableReason?: string | null;
}> {
  const query = mode === 'exakt' ? '' : `?mode=${encodeURIComponent(mode)}`;
  return request(`/documents/${documentId}/layout-typst${query}`);
}

export async function fetchDocumentLayoutCompareSummary(
  documentId: string,
  init?: { timeoutMs?: number }
): Promise<LayoutCompareSummary> {
  return request(`/documents/${documentId}/layout-compare/summary`, init);
}

export async function fetchDocumentLayoutCompareMetrics(
  documentId: string,
  from?: number,
  to?: number,
  init?: { timeoutMs?: number }
): Promise<LayoutCompareMetrics> {
  const params = new URLSearchParams();
  if (from !== undefined) params.set('from', String(from));
  if (to !== undefined) params.set('to', String(to));
  const query = params.toString();
  return request(
    `/documents/${documentId}/layout-compare/metrics${query ? `?${query}` : ''}`,
    init
  );
}

export async function fetchDocumentLayoutComparePage(
  documentId: string,
  pageNumber: number,
  includeHeatmap = true,
  init?: { timeoutMs?: number }
): Promise<LayoutComparePagePayload> {
  const heatmapQuery = includeHeatmap ? '' : '?heatmap=0';
  return request(
    `/documents/${documentId}/layout-compare/pages/${String(pageNumber)}${heatmapQuery}`,
    init
  );
}

export async function updateDocument(
  id: string,
  body: UpdateDocumentRequest
): Promise<UpdateDocumentResponse> {
  return request(`/documents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await request(`/documents/${id}`, { method: 'DELETE' });
}

export async function requeueDocumentExtraction(documentId: string): Promise<void> {
  await request(`/documents/${documentId}/extraction/requeue`, { method: 'POST' });
}

export async function bulkDocuments(body: DocumentBulkRequest): Promise<{ affected: number }> {
  return request(`/documents/bulk`, { method: 'POST', body: JSON.stringify(body) });
}

export async function moveDocuments(body: MoveDocumentsRequest): Promise<MoveDocumentsResponse> {
  return request<MoveDocumentsResponse>('/documents/move', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function uploadDocument(
  file: File,
  placement?: { folderId?: string }
): Promise<DocumentDto> {
  const form = new FormData();
  form.append('file', file);
  const params = new URLSearchParams();
  if (placement?.folderId) params.set('folderId', placement.folderId);
  const qs = params.toString();
  const response = await fetch(`${baseURL}/documents${qs ? `?${qs}` : ''}`, {
    method: 'POST',
    body: form,
    credentials: 'include',
  });
  if (!response.ok) {
    const bodyUnknown: unknown = await response.json().catch(() => ({}));
    const errBody = isRecord(bodyUnknown) ? bodyUnknown : {};
    throwApiRequestError(response.status, errBody, response.headers.get('x-request-id'));
  }
  notifyApiRequestSucceeded();
  return response.json() as Promise<DocumentDto>;
}

export async function listTags(): Promise<TagDto[]> {
  const data = await request<{ items: TagDto[] }>('/tags');
  return data.items;
}

export async function searchTagsPage(query: TagSearchQuery): Promise<TagSearchPageDto> {
  const qs = queryString({
    q: query.q,
    limit: query.limit != null ? String(query.limit) : undefined,
    cursor: query.cursor,
  });
  return request(`/tags/search${qs}`);
}

export async function createTag(body: CreateTagRequest): Promise<TagDto> {
  return request<TagDto>('/tags', { method: 'POST', body: JSON.stringify(body) });
}

export async function updateTag(id: string, body: UpdateTagRequest): Promise<TagDto> {
  return request<TagDto>(`/tags/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
}

export async function deleteTag(id: string): Promise<void> {
  await request(`/tags/${id}`, { method: 'DELETE' });
}

export async function listLabelRecommendations(): Promise<LabelRecommendationListResponse> {
  return request<LabelRecommendationListResponse>('/labels/recommendations');
}

export async function getLabelMap(): Promise<LabelMapResponseDto> {
  return request<LabelMapResponseDto>('/labels/map');
}

export async function getLabelDocumentInventorySummary(): Promise<LabelDocumentInventorySummaryResponseDto> {
  return request<LabelDocumentInventorySummaryResponseDto>('/labels/document-inventory/summary');
}

export async function acceptLabelRecommendation(
  recommendationId: string,
  body: Omit<AcceptLabelRecommendationRequest, 'recommendationId'> = {}
): Promise<{ tagId: string; action: string }> {
  return request(`/labels/recommendations/${encodeURIComponent(recommendationId)}/accept`, {
    method: 'POST',
    body: JSON.stringify({ ...body, recommendationId }),
  });
}

export async function dismissLabelRecommendation(
  recommendationId: string,
  body: DismissLabelRecommendationRequest = {}
): Promise<void> {
  await request(`/labels/recommendations/${encodeURIComponent(recommendationId)}/dismiss`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function listLabelRecommendationBlocklist(): Promise<LabelRecommendationBlocklistResponse> {
  return request<LabelRecommendationBlocklistResponse>('/labels/recommendation-blocklist');
}

export async function removeLabelRecommendationBlocklistPattern(id: string): Promise<void> {
  await request(`/labels/recommendation-blocklist/patterns/${id}`, { method: 'DELETE' });
}

export async function addLabelRecommendationBlocklist(
  phrase: string
): Promise<LabelRecommendationBlocklistEntryDto> {
  const body: AddLabelRecommendationBlocklistRequest = { phrase };
  return request<LabelRecommendationBlocklistEntryDto>('/labels/recommendation-blocklist', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function removeLabelRecommendationBlocklist(id: string): Promise<void> {
  await request(`/labels/recommendation-blocklist/${id}`, { method: 'DELETE' });
}

export async function listRecognizedFields(): Promise<RecognizedFieldDefinitionDto[]> {
  const data = await request<{ items: RecognizedFieldDefinitionDto[] }>('/recognized-fields');
  return data.items;
}

export async function listExtractionSchemas(): Promise<ExtractionSchemaDto[]> {
  const data = await request<{ items: ExtractionSchemaDto[] }>('/extraction-schemas');
  return data.items;
}

export async function getExtractionSchema(id: string): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>(`/extraction-schemas/${encodeURIComponent(id)}`);
}

export async function createExtractionSchema(
  body: CreateExtractionSchemaRequest
): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>('/extraction-schemas', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateExtractionSchema(
  id: string,
  body: UpdateExtractionSchemaRequest
): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>(`/extraction-schemas/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function publishExtractionSchema(
  id: string,
  note?: string
): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>(`/extraction-schemas/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export async function activateExtractionSchemaVersion(
  id: string,
  version: number
): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>(`/extraction-schemas/${encodeURIComponent(id)}/activate`, {
    method: 'POST',
    body: JSON.stringify({ version }),
  });
}

export async function deactivateExtractionSchema(id: string): Promise<ExtractionSchemaDto> {
  return request<ExtractionSchemaDto>(`/extraction-schemas/${encodeURIComponent(id)}/deactivate`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function deleteExtractionSchema(id: string): Promise<void> {
  await request(`/extraction-schemas/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function getSchemaDataView(
  schemaId: string,
  layer: DataViewLayer
): Promise<DataViewDto> {
  return request<DataViewDto>(
    `/extraction-schemas/${encodeURIComponent(schemaId)}/data${queryString({ layer })}`
  );
}

export async function publishSchemaData(
  schemaId: string,
  documentIds: string[]
): Promise<PublishDataRowsResponse> {
  return request<PublishDataRowsResponse>(
    `/extraction-schemas/${encodeURIComponent(schemaId)}/data/publish`,
    { method: 'POST', body: JSON.stringify({ documentIds }) }
  );
}

export async function listSchemaDataRevisions(
  schemaId: string,
  documentId: string
): Promise<DataRevisionDto[]> {
  const data = await request<{ items: DataRevisionDto[] }>(
    `/extraction-schemas/${encodeURIComponent(schemaId)}/data/${encodeURIComponent(documentId)}/revisions`
  );
  return data.items;
}

export async function searchRecognizedFieldFilterValuesPage(
  query: RecognizedFieldFilterValuesQuery
): Promise<RecognizedFieldFilterValuesPageDto> {
  const qs = queryString({
    key: query.key,
    q: query.q,
    limit: query.limit != null ? String(query.limit) : undefined,
    cursor: query.cursor,
  });
  return request(`/recognized-fields/filter-values${qs}`);
}

export async function replaceRecognizedFields(
  body: ReplaceRecognizedFieldsRequest
): Promise<RecognizedFieldDefinitionDto[]> {
  const data = await request<{ items: RecognizedFieldDefinitionDto[] }>('/recognized-fields', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return data.items;
}

async function mutateDocumentTags(
  documentId: string,
  path: string,
  method: 'POST' | 'DELETE'
): Promise<DocumentDto> {
  await request(path, { method });
  return getDocument(documentId);
}

export function assignDocumentTag(documentId: string, tagId: string): Promise<DocumentDto> {
  return mutateDocumentTags(documentId, `/documents/${documentId}/tags/${tagId}`, 'POST');
}

export function acceptDocumentTagSuggestion(
  documentId: string,
  tagId: string
): Promise<DocumentDto> {
  return mutateDocumentTags(
    documentId,
    `/documents/${documentId}/tag-suggestions/${tagId}/accept`,
    'POST'
  );
}

export async function dismissDocumentTagSuggestion(
  documentId: string,
  tagId: string
): Promise<DocumentDto> {
  await request(`/documents/${documentId}/tag-suggestions/${tagId}/dismiss`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return getDocument(documentId);
}

export async function getDocumentReviewQueueSummary(): Promise<DocumentReviewQueueSummaryDto> {
  return request<DocumentReviewQueueSummaryDto>('/review-queue/summary');
}

export async function listDocumentReviewQueuePage(options?: {
  limit?: number;
  cursor?: string;
}): Promise<DocumentReviewQueueResponseDto> {
  const qs = queryString({
    limit: options?.limit != null ? String(options.limit) : undefined,
    cursor: options?.cursor,
  });
  return request<DocumentReviewQueueResponseDto>(`/review-queue${qs}`);
}

export async function acceptDocumentReviewHighConfidenceBatch(
  minConfidence = 0.9
): Promise<AcceptDocumentReviewBatchResponseDto> {
  return request<AcceptDocumentReviewBatchResponseDto>('/review-queue/accept-high-confidence', {
    method: 'POST',
    body: JSON.stringify({ minConfidence }),
  });
}

export async function archiveHashIdenticalDuplicateSets(): Promise<{ setsArchived: number }> {
  return request<{ setsArchived: number }>('/review-queue/archive-hash-identical-duplicates', {
    method: 'POST',
  });
}

export async function applyDocumentLabelCorrection(
  documentId: string,
  toTagId: string
): Promise<ApplyLabelCorrectionResponse> {
  const result = await request<ApplyLabelCorrectionResponse>(
    `/documents/${documentId}/label-corrections`,
    { method: 'POST', body: JSON.stringify({ toTagId }) }
  );
  return result;
}

export async function withdrawDocumentLabelCorrection(
  documentId: string,
  correctionId: string
): Promise<DocumentDto> {
  await request(`/documents/${documentId}/label-corrections/${correctionId}/withdraw`, {
    method: 'POST',
  });
  return getDocument(documentId);
}

export function removeDocumentTag(documentId: string, tagId: string): Promise<DocumentDto> {
  return mutateDocumentTags(documentId, `/documents/${documentId}/tags/${tagId}`, 'DELETE');
}

export async function listFolders(): Promise<FolderDto[]> {
  const data = await request<{ items: FolderDto[] }>('/folders');
  return data.items;
}

export async function createFolder(body: CreateFolderRequest): Promise<FolderDto> {
  const folder = await request<FolderDto>('/folders', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return folder;
}

export async function updateFolder(id: string, body: UpdateFolderRequest): Promise<FolderDto> {
  const folder = await request<FolderDto>(`/folders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  return folder;
}

export async function deleteFolder(id: string): Promise<void> {
  await request(`/folders/${id}`, { method: 'DELETE' });
}

export async function listDuplicateSetsPage(options?: {
  documentId?: string;
  limit?: number;
  cursor?: string;
}): Promise<DuplicateSetListResponse> {
  const qs = queryString({
    documentId: options?.documentId,
    limit: options?.limit != null ? String(options.limit) : undefined,
    cursor: options?.cursor,
  });
  return request<DuplicateSetListResponse>(`/duplicate-sets${qs}`);
}

export async function listDuplicateSets(documentId?: string): Promise<DuplicateSetDto[]> {
  const data = await listDuplicateSetsPage({ documentId });
  return data.items;
}

export async function archiveDuplicateSet(setId: string): Promise<void> {
  await request(`/duplicate-sets/${encodeURIComponent(setId)}/archive`, { method: 'POST' });
}

export async function dismissDuplicateSet(setId: string): Promise<void> {
  await request(`/duplicate-sets/${encodeURIComponent(setId)}/dismiss`, { method: 'POST' });
}

export async function getDuplicateStack(documentId: string): Promise<DuplicateStackDto | null> {
  const data = await request<{ stack: DuplicateStackDto | null }>(
    `/documents/${documentId}/duplicate-stack`
  );
  return data.stack;
}

export async function setDuplicateStackPrimary(
  primaryContextDocumentId: string,
  stackId: string,
  documentId: string
): Promise<DuplicateStackDto | null> {
  const data = await request<{ stack: DuplicateStackDto | null }>(
    `/documents/${primaryContextDocumentId}/duplicate-stack/set-primary`,
    {
      method: 'POST',
      body: JSON.stringify({ stackId, documentId }),
    }
  );
  return data.stack;
}

export async function keepDuplicateStackVersion(
  primaryDocumentId: string,
  versionDocumentId: string
): Promise<DuplicateStackDto | null> {
  const data = await request<{ stack: DuplicateStackDto | null }>(
    `/documents/${primaryDocumentId}/duplicate-stack/keep-version`,
    {
      method: 'POST',
      body: JSON.stringify({ versionDocumentId }),
    }
  );
  return data.stack;
}

export async function markDuplicateStackNotDuplicate(
  primaryDocumentId: string,
  otherDocumentId: string
): Promise<void> {
  await request(`/documents/${primaryDocumentId}/duplicate-stack/not-duplicate`, {
    method: 'POST',
    body: JSON.stringify({ otherDocumentId }),
  });
}

export async function restoreDuplicateStackPair(
  primaryDocumentId: string,
  otherDocumentId: string
): Promise<void> {
  await request(`/documents/${primaryDocumentId}/duplicate-stack/restore-pair`, {
    method: 'POST',
    body: JSON.stringify({ otherDocumentId }),
  });
}

export async function getUserSettings(): Promise<UserSettingsDto> {
  return request<UserSettingsDto>('/settings');
}

export async function getWorkspaceMlSettings(): Promise<WorkspaceMlSettingsDto> {
  return request<WorkspaceMlSettingsDto>('/settings/workspace-ml');
}

export async function updateWorkspaceMlSettings(
  body: UpdateWorkspaceMlSettingsRequest
): Promise<WorkspaceMlSettingsDto> {
  return request<WorkspaceMlSettingsDto>('/settings/workspace-ml', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function getRemoteConfig(): Promise<RemoteConfigDto> {
  return request<RemoteConfigDto>('/remote-config');
}

export async function globalSearch(
  params: { q: string; types?: string; limit?: number },
  init?: { signal?: AbortSignal }
): Promise<GlobalSearchResponseDto> {
  const search = new URLSearchParams();
  search.set('q', params.q);
  if (params.types) search.set('types', params.types);
  if (params.limit != null) search.set('limit', String(params.limit));
  return request<GlobalSearchResponseDto>(`/search?${search.toString()}`, {
    signal: init?.signal,
  });
}

export async function updateUserSettings(
  body: UpdateUserSettingsRequest
): Promise<UserSettingsDto> {
  return request<UserSettingsDto>('/settings', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function listExtractionEngines(): Promise<ExtractionEngineInfo[]> {
  const data = await request<{ engines: ExtractionEngineInfo[] }>('/settings/extraction-engines');
  return data.engines;
}

export async function getConnectorCatalog(): Promise<ConnectorCatalogResponse> {
  return request<ConnectorCatalogResponse>('/connectors/catalog');
}

export async function listConnectorInstallations(): Promise<ConnectorInstallationDto[]> {
  const data = await request<{ installations: ConnectorInstallationDto[] }>(
    '/connectors/installations'
  );
  return data.installations;
}

export async function createConnectorInstallation(
  body: CreateConnectorInstallationRequest
): Promise<ConnectorInstallationDto> {
  return request<ConnectorInstallationDto>('/connectors/installations', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function deleteConnectorInstallation(installationId: string): Promise<void> {
  await requestNoContent(`/connectors/installations/${encodeURIComponent(installationId)}`, {
    method: 'DELETE',
  });
}

export async function getConnectorInstallation(
  installationId: string
): Promise<ConnectorInstallationDto> {
  return request<ConnectorInstallationDto>(
    `/connectors/installations/${encodeURIComponent(installationId)}`
  );
}

export async function updateConnectorInstallation(
  installationId: string,
  body: UpdateConnectorInstallationRequest
): Promise<ConnectorInstallationDto> {
  return request<ConnectorInstallationDto>(
    `/connectors/installations/${encodeURIComponent(installationId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
}

export async function previewConnectorSourceNodes(
  pluginId: string,
  credentials: Record<string, string>,
  parentPath = ''
): Promise<ConnectorSourceTreeNodeDto[]> {
  const data = await request<{ nodes: ConnectorSourceTreeNodeDto[] }>(
    `/connectors/plugins/${encodeURIComponent(pluginId)}/source-nodes/preview`,
    {
      method: 'POST',
      body: JSON.stringify({ credentials, parentPath }),
    }
  );
  return data.nodes;
}

export async function listConnectorInstallationSourceNodes(
  installationId: string,
  parentPath = ''
): Promise<ConnectorSourceTreeNodeDto[]> {
  const params = new URLSearchParams();
  if (parentPath) params.set('parentPath', parentPath);
  const query = params.toString();
  const data = await request<{ nodes: ConnectorSourceTreeNodeDto[] }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/source-nodes${query ? `?${query}` : ''}`
  );
  return data.nodes;
}

export async function getPaperlessInstallation(
  installationId: string
): Promise<PaperlessInstallationDto> {
  return request<PaperlessInstallationDto>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless`
  );
}

export async function testPaperlessInstallationConnection(
  installationId: string,
  credentials: Record<string, string>
): Promise<{ ok: true; apiVersion: number }> {
  return request<{ ok: true; apiVersion: number }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/test-connection`,
    {
      method: 'POST',
      body: JSON.stringify({ credentials }),
    }
  );
}

export async function updatePaperlessInstallation(
  installationId: string,
  body: {
    displayName?: string;
    credentials?: Record<string, string>;
    keepOcrText?: boolean;
    rerunOcr?: boolean;
    includeArchivedPdf?: boolean;
  }
): Promise<void> {
  await request(`/connectors/installations/${encodeURIComponent(installationId)}/paperless`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function paperlessImportDryRun(
  installationId: string
): Promise<{ summary: PaperlessImportDryRunSummaryDto }> {
  return request<{ summary: PaperlessImportDryRunSummaryDto }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/dry-run`,
    { method: 'POST', body: '{}' }
  );
}

export async function startPaperlessImport(
  installationId: string
): Promise<{ run: PaperlessImportRunDto }> {
  return request<{ run: PaperlessImportRunDto }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/import`,
    { method: 'POST', body: '{}' }
  );
}

export async function retryFailedPaperlessImport(
  installationId: string
): Promise<{ run: PaperlessImportRunDto }> {
  return request<{ run: PaperlessImportRunDto }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/import-runs/retry-failed`,
    { method: 'POST', body: '{}' }
  );
}

export async function getPaperlessImportRun(
  installationId: string,
  runId: string
): Promise<{ run: PaperlessImportRunDto; errors: PaperlessImportRunErrorDto[] }> {
  return request<{ run: PaperlessImportRunDto; errors: PaperlessImportRunErrorDto[] }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/import-runs/${encodeURIComponent(runId)}`
  );
}

export async function getLatestPaperlessImportRun(
  installationId: string
): Promise<{ run: PaperlessImportRunDto; errors: PaperlessImportRunErrorDto[] }> {
  return request<{ run: PaperlessImportRunDto; errors: PaperlessImportRunErrorDto[] }>(
    `/connectors/installations/${encodeURIComponent(installationId)}/paperless/import-runs/latest`
  );
}

export async function startConnectorOAuth(
  pluginId: 'gmail' | 'outlook',
  body: { displayName: string; accountHint?: string }
): Promise<{ authorizationUrl: string }> {
  return request<{ authorizationUrl: string }>(
    `/connectors/oauth/${encodeURIComponent(pluginId)}/start`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export async function compareDocumentExtraction(
  documentId: string,
  body: { engines?: string[]; maxPages?: number }
): Promise<ExtractionCompareResponse> {
  return request<ExtractionCompareResponse>(`/documents/${documentId}/extraction/compare`, {
    method: 'POST',
    body: JSON.stringify(body),
    timeoutMs: 180_000,
  });
}

export async function submitExtractionArenaRating(
  documentId: string,
  body: ExtractionArenaRatingRequest
): Promise<void> {
  await request(`/documents/${documentId}/extraction/arena-rating`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getAdminAccess(): Promise<AdminAccessResponse> {
  return request<AdminAccessResponse>('/admin/access');
}

export async function getPasswordPolicy(): Promise<PasswordPolicyDto> {
  return request<PasswordPolicyDto>('/auth/password-policy');
}

export interface SignUpStatus {
  selfRegistration: boolean;
  closedBeta: boolean;
}

export async function getSignUpStatus(): Promise<SignUpStatus> {
  return request<SignUpStatus>('/auth/sign-up-status');
}

export async function getAuthSignInOptions(): Promise<AuthSignInOptionsDto> {
  return request<AuthSignInOptionsDto>('/auth/sign-in-options');
}

export async function getAdminAuthSignInSettings(): Promise<AdminAuthSignInSettingsDto> {
  return request<AdminAuthSignInSettingsDto>('/admin/auth-sign-in');
}

export async function createAdminOidcProvider(
  body: CreateAdminOidcProviderRequest
): Promise<AdminOidcProviderDto> {
  return request<AdminOidcProviderDto>('/admin/oidc-providers', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateAdminOidcProvider(
  id: string,
  body: UpdateAdminOidcProviderRequest
): Promise<AdminOidcProviderDto> {
  return request<AdminOidcProviderDto>(`/admin/oidc-providers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function deleteAdminOidcProvider(id: string): Promise<void> {
  await request(`/admin/oidc-providers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function getAdminPasswordPolicy(): Promise<PasswordPolicyDto> {
  return request<PasswordPolicyDto>('/admin/password-policy');
}

export async function updateAdminPasswordPolicy(
  body: PasswordPolicyDto
): Promise<PasswordPolicyDto> {
  return request<PasswordPolicyDto>('/admin/password-policy', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function listAdminUsersPage(options?: {
  search?: string;
  limit?: number;
  cursor?: string;
}): Promise<AdminUserListResponse> {
  const qs = queryString({
    search: options?.search?.trim() ? options.search.trim() : undefined,
    limit: options?.limit != null ? String(options.limit) : undefined,
    cursor: options?.cursor,
  });
  return request<AdminUserListResponse>(`/admin/users${qs}`);
}

export async function inviteAdminUser(body: InviteAdminUserRequest): Promise<AdminUserDto> {
  return request<AdminUserDto>('/admin/users/invite', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function setAdminUserRole(
  userId: string,
  body: SetAdminUserRoleRequest
): Promise<void> {
  await request(`/admin/users/${encodeURIComponent(userId)}/role`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function banAdminUser(userId: string, body: BanAdminUserRequest): Promise<void> {
  await request(`/admin/users/${encodeURIComponent(userId)}/ban`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function unbanAdminUser(userId: string): Promise<void> {
  await request(`/admin/users/${encodeURIComponent(userId)}/unban`, { method: 'POST' });
}

export async function revokeAdminUserSessions(userId: string): Promise<void> {
  await request(`/admin/users/${encodeURIComponent(userId)}/revoke-sessions`, {
    method: 'POST',
  });
}

export async function acceptUserInvitation(body: {
  token: string;
  password: string;
}): Promise<void> {
  await request<{ ok: true }>('/invitations/accept', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function resendAdminUserInvitation(userId: string): Promise<void> {
  await request<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}/resend-invitation`, {
    method: 'POST',
  });
}

export async function revokeAdminUserInvitation(userId: string): Promise<void> {
  await request<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}/revoke-invitation`, {
    method: 'POST',
  });
}

export async function listSavedDocumentViewsPage(options?: {
  limit?: number;
  cursor?: string;
}): Promise<SavedDocumentViewListResponse> {
  const qs = queryString({
    limit: options?.limit != null ? String(options.limit) : undefined,
    cursor: options?.cursor,
  });
  return request<SavedDocumentViewListResponse>(`/saved-views${qs}`);
}


export async function getSavedDocumentView(id: string): Promise<SavedDocumentViewDto> {
  return request<SavedDocumentViewDto>(`/saved-views/${encodeURIComponent(id)}`);
}

export async function createSavedDocumentView(
  body: CreateSavedDocumentViewRequest
): Promise<SavedDocumentViewDto> {
  return request<SavedDocumentViewDto>('/saved-views', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateSavedDocumentView(
  id: string,
  body: UpdateSavedDocumentViewRequest
): Promise<SavedDocumentViewDto> {
  return request<SavedDocumentViewDto>(`/saved-views/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteSavedDocumentView(id: string): Promise<void> {
  await requestNoContent(`/saved-views/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function reorderSavedDocumentViews(
  body: ReorderSavedDocumentViewsRequest
): Promise<void> {
  await requestNoContent('/saved-views/reorder', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}




export async function getDashboardStatistics(): Promise<DashboardStatisticsDto> {
  return request<DashboardStatisticsDto>('/dashboard/statistics');
}

export async function getInstallationAdminStatus(): Promise<{ isInstallationAdmin: boolean }> {
  return request<{ isInstallationAdmin: boolean }>('/dashboard/installation-admin');
}

export async function getSftpIngressServer(): Promise<SftpIngressServerInfoDto> {
  return request<SftpIngressServerInfoDto>('/sftp-ingress/server');
}

export async function listSftpIngressAccounts(): Promise<SftpIngressAccountDto[]> {
  const res = await request<{ accounts: SftpIngressAccountDto[] }>('/sftp-ingress/accounts');
  return res.accounts;
}

export async function createSftpIngressAccount(
  body: SftpIngressCreateAccountRequest
): Promise<SftpIngressCreateAccountResponseDto> {
  return request<SftpIngressCreateAccountResponseDto>('/sftp-ingress/accounts', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function revokeSftpIngressAccount(accountId: string): Promise<void> {
  await request(`/sftp-ingress/accounts/${encodeURIComponent(accountId)}`, { method: 'DELETE' });
}

export async function listSftpIngressEvents(
  accountId: string,
  limit = 20
): Promise<SftpIngressEventDto[]> {
  const res = await request<{ events: SftpIngressEventDto[] }>(
    `/sftp-ingress/accounts/${encodeURIComponent(accountId)}/events?limit=${String(limit)}`
  );
  return res.events;
}

export async function probeSftpFetchHostKey(
  body: SftpFetchHostProbeRequest
): Promise<SftpFetchHostProbeResponse> {
  return request<SftpFetchHostProbeResponse>('/connectors/plugins/sftp_fetch/probe-host-key', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
