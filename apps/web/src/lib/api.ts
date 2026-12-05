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
  ApplyLabelCorrectionResponse,
  AuthSignInOptionsDto,
  BanAdminUserRequest,
  ConnectorCatalogResponse,
  ConnectorInstallationDto,
  ConnectorSourceTreeNodeDto,
  CreateAdminOidcProviderRequest,
  CreateConnectorInstallationRequest,
  CreateFolderRequest,
  CreateSavedDocumentViewRequest,
  CreateTagRequest,
  DashboardLayoutResponse,
  DashboardStatisticsDto,
  DashboardWidgetDocumentPreviewsQuery,
  DashboardWidgetDocumentPreviewsResponseDto,
  DismissLabelRecommendationRequest,
  DocumentDto,
  DocumentReviewQueueResponseDto,
  DocumentReviewQueueSummaryDto,
  DuplicateSetDto,
  DuplicateSetListResponse,
  DuplicateStackDto,
  ExtractionArenaRatingRequest,
  ExtractionCompareResponse,
  ExtractionEngineInfo,
  FolderDto,
  GlobalSearchResponseDto,
  InviteAdminUserRequest,
  LabelDocumentInventorySummaryResponseDto,
  LabelMapResponseDto,
  LabelRecommendationBlocklistEntryDto,
  LabelRecommendationBlocklistResponse,
  LabelRecommendationListResponse,
  PaperlessImportDryRunSummaryDto,
  PaperlessImportRunDto,
  PaperlessImportRunErrorDto,
  PaperlessInstallationDto,
  PasswordPolicyDto,
  RecognizedFieldDefinitionDto,
  RecognizedFieldFilterValuesPageDto,
  RecognizedFieldFilterValuesQuery,
  RemoteConfigDto,
  ReorderSavedDocumentViewsRequest,
  ReplaceDashboardLayoutRequest,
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
  UpdateFolderRequest,
  UpdateSavedDocumentViewRequest,
  UpdateTagRequest,
  UpdateUserSettingsRequest,
  UpdateWorkspaceMlSettingsRequest,
  UserSettingsDto,
  WorkspaceMlSettingsDto,
} from '@docuvate/contracts';

import { apiBaseUrl } from './apiBaseUrl';
import { apiQueryString, apiRequest, apiRequestNoContent } from './apiHttp';
import {
  applyDocumentFieldCorrection,
  applyDocumentPageTransform,
  applyDocumentTableCorrection,
  bulkDocuments,
  confirmDocumentField,
  deleteDocument,
  documentContentUrl,
  exportDocumentFieldValues,
  fetchDocumentContentBlob,
  fetchDocumentLayoutCompareMetrics,
  fetchDocumentLayoutComparePage,
  fetchDocumentLayoutCompareSummary,
  fetchDocumentLayoutHtml,
  fetchDocumentLayoutIr,
  fetchDocumentLayoutTypst,
  fetchDocumentPreviewBlob,
  fetchDocumentTagSuggestionsBatch,
  getDocument,
  listDocumentFieldSuggestionDecisions,
  listDocumentLayoutTokens,
  listDocumentPageTransforms,
  listDocumentRegions,
  listDocuments,
  listDocumentsPage,
  moveDocuments,
  requeueDocumentExtraction,
  updateDocument,
  uploadDocument,
  withdrawDocumentFieldCorrection,
  withdrawDocumentTableCorrection,
} from './documentsApi';

export { apiBaseUrl };
export {
  applyDocumentFieldCorrection,
  applyDocumentPageTransform,
  applyDocumentTableCorrection,
  bulkDocuments,
  confirmDocumentField,
  deleteDocument,
  documentContentUrl,
  exportDocumentFieldValues,
  fetchDocumentContentBlob,
  fetchDocumentLayoutCompareMetrics,
  fetchDocumentLayoutComparePage,
  fetchDocumentLayoutCompareSummary,
  fetchDocumentLayoutHtml,
  fetchDocumentLayoutIr,
  fetchDocumentLayoutTypst,
  fetchDocumentPreviewBlob,
  fetchDocumentTagSuggestionsBatch,
  getDocument,
  listDocumentFieldSuggestionDecisions,
  listDocumentLayoutTokens,
  listDocumentPageTransforms,
  listDocumentRegions,
  listDocuments,
  listDocumentsPage,
  moveDocuments,
  requeueDocumentExtraction,
  updateDocument,
  uploadDocument,
  withdrawDocumentFieldCorrection,
  withdrawDocumentTableCorrection,
};

const request = apiRequest;
const requestNoContent = apiRequestNoContent;
const queryString = apiQueryString;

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
  return request<FolderDto>('/folders', { method: 'POST', body: JSON.stringify(body) });
}

export async function updateFolder(id: string, body: UpdateFolderRequest): Promise<FolderDto> {
  return request<FolderDto>(`/folders/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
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

export async function listSavedDocumentViews(): Promise<SavedDocumentViewDto[]> {
  const data = await listSavedDocumentViewsPage();
  return data.items;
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

export async function getDashboardLayout(): Promise<DashboardLayoutResponse> {
  return request<DashboardLayoutResponse>('/dashboard');
}

export async function replaceDashboardLayout(
  body: ReplaceDashboardLayoutRequest
): Promise<DashboardLayoutResponse> {
  return request<DashboardLayoutResponse>('/dashboard', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function getDashboardWidgetDocumentPreviews(
  query: DashboardWidgetDocumentPreviewsQuery
): Promise<DashboardWidgetDocumentPreviewsResponseDto> {
  const qs = queryString({
    type: query.type,
    limit: query.limit != null ? String(query.limit) : undefined,
    savedViewId: query.savedViewId,
  });
  return request<DashboardWidgetDocumentPreviewsResponseDto>(
    `/dashboard/widget-document-previews${qs}`
  );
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
