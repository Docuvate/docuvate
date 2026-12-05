// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ApplyFieldCorrectionRequest,
  ApplyFieldCorrectionResponse,
  ApplyTableCorrectionRequest,
  ApplyTableCorrectionResponse,
  ConfirmDocumentFieldResponse,
  DocumentBulkRequest,
  DocumentDto,
  DocumentLayoutTokensResponse,
  DocumentListQuery,
  DocumentListResponseDto,
  DocumentRegionListResponse,
  DocumentRegionRole,
  DocumentTagSuggestionsBatchRequestDto,
  DocumentTagSuggestionsBatchResponseDto,
  LayoutIrDocument,
  MoveDocumentsRequest,
  MoveDocumentsResponse,
  UpdateDocumentRequest,
  UpdateDocumentResponse,
} from '@docuvate/contracts';

import i18n from '../i18n';
import { isRecord, notifyApiRequestSucceeded, throwApiRequestError } from './apiErrors';
import {
  apiClientBaseUrl,
  apiQueryString,
  apiRequest,
  apiRequestNoContent,
} from './apiHttp';
import type {
  LayoutCompareMetrics,
  LayoutComparePagePayload,
  LayoutCompareSummary,
} from './layoutCompare';

export function documentContentUrl(id: string, download = false): string {
  return `${apiClientBaseUrl()}/documents/${id}/content${download ? '?download=1' : ''}`;
}

function documentPreviewUrl(id: string): string {
  return `${apiClientBaseUrl()}/documents/${id}/preview`;
}

export async function fetchDocumentPreviewBlob(id: string): Promise<Blob> {
  const response = await fetch(documentPreviewUrl(id), {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(i18n.t('errors.previewLoadFailed'));
  return response.blob();
}

export async function fetchDocumentContentBlob(id: string): Promise<Blob> {
  const response = await fetch(`${apiClientBaseUrl()}/documents/${id}/content`, {
    credentials: 'include',
  });
  if (!response.ok) throw new Error(i18n.t('errors.previewLoadFailed'));
  return response.blob();
}

function documentListQueryString(filters: DocumentListQuery): string {
  const fieldFilters = filters.fieldFilters?.filter(
    (entry) => entry.fieldKey.trim() && entry.valueText.trim()
  );
  return apiQueryString({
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
  return apiRequest<DocumentListResponseDto>(`/documents${qs}`);
}

export async function fetchDocumentTagSuggestionsBatch(
  documentIds: string[]
): Promise<DocumentTagSuggestionsBatchResponseDto> {
  const body: DocumentTagSuggestionsBatchRequestDto = { documentIds };
  return apiRequest<DocumentTagSuggestionsBatchResponseDto>('/documents/tag-suggestions', {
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
  const response = await fetch(`${apiClientBaseUrl()}/documents/export?${query}`, {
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
  return apiRequest<DocumentDto>(`/documents/${id}`);
}

export async function fetchDocumentLayoutIr(documentId: string): Promise<LayoutIrDocument> {
  return apiRequest<LayoutIrDocument>(`/documents/${documentId}/layout-ir`);
}

export async function listDocumentLayoutTokens(
  documentId: string,
  page?: number
): Promise<DocumentLayoutTokensResponse> {
  return apiRequest<DocumentLayoutTokensResponse>(
    `/documents/${documentId}/layout/tokens${apiQueryString({
      page: page != null ? String(page) : undefined,
    })}`
  );
}

export async function listDocumentRegions(
  documentId: string,
  role?: DocumentRegionRole
): Promise<DocumentRegionListResponse> {
  return apiRequest<DocumentRegionListResponse>(
    `/documents/${documentId}/regions${apiQueryString({ role })}`
  );
}

export async function applyDocumentFieldCorrection(
  documentId: string,
  body: ApplyFieldCorrectionRequest
): Promise<ApplyFieldCorrectionResponse | null> {
  const result = await apiRequest<ApplyFieldCorrectionResponse | undefined>(
    `/documents/${documentId}/corrections`,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return result ?? null;
}

export async function withdrawDocumentFieldCorrection(
  documentId: string,
  correctionId: string
): Promise<void> {
  await apiRequestNoContent(`/documents/${documentId}/corrections/${correctionId}/withdraw`, {
    method: 'POST',
  });
}

export async function applyDocumentTableCorrection(
  documentId: string,
  body: ApplyTableCorrectionRequest
): Promise<ApplyTableCorrectionResponse | null> {
  const result = await apiRequest<ApplyTableCorrectionResponse | undefined>(
    `/documents/${documentId}/table-corrections`,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return result ?? null;
}

export async function withdrawDocumentTableCorrection(
  documentId: string,
  correctionId: string
): Promise<void> {
  await apiRequestNoContent(`/documents/${documentId}/table-corrections/${correctionId}/withdraw`, {
    method: 'POST',
  });
}



export async function listDocumentFieldSuggestionDecisions(
  documentId: string
): Promise<import('@docuvate/contracts').FieldSuggestionDecisionsResponse> {
  return apiRequest(`/documents/${documentId}/field-suggestion-decisions`);
}

export async function listDocumentPageTransforms(
  documentId: string
): Promise<import('@docuvate/contracts').DocumentPageTransformsResponse> {
  return apiRequest(`/documents/${documentId}/page-transforms`);
}

export async function applyDocumentPageTransform(
  documentId: string,
  page: number,
  body: import('@docuvate/contracts').ApplyPageTransformRequest
): Promise<import('@docuvate/contracts').ApplyPageTransformResponse> {
  return apiRequest(`/documents/${documentId}/pages/${String(page)}/transform`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function confirmDocumentField(
  documentId: string,
  fieldKey: string,
  value: string
): Promise<ConfirmDocumentFieldResponse> {
  return apiRequest<ConfirmDocumentFieldResponse>(`/documents/${documentId}/field-confirmations`, {
    method: 'POST',
    body: JSON.stringify({ fieldKey, value }),
  });
}

export async function fetchDocumentLayoutHtml(
  documentId: string
): Promise<{ html: string; reconstructionReliable: boolean; unreliableReason?: string | null }> {
  return apiRequest(`/documents/${documentId}/layout-html`);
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
  return apiRequest(`/documents/${documentId}/layout-typst${query}`);
}

export async function fetchDocumentLayoutCompareSummary(
  documentId: string,
  init?: { timeoutMs?: number }
): Promise<LayoutCompareSummary> {
  return apiRequest(`/documents/${documentId}/layout-compare/summary`, init);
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
  return apiRequest(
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
  return apiRequest(
    `/documents/${documentId}/layout-compare/pages/${String(pageNumber)}${heatmapQuery}`,
    init
  );
}

export async function updateDocument(
  id: string,
  body: UpdateDocumentRequest
): Promise<UpdateDocumentResponse> {
  return apiRequest(`/documents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await apiRequest(`/documents/${id}`, { method: 'DELETE' });
}

export async function requeueDocumentExtraction(documentId: string): Promise<void> {
  await apiRequest(`/documents/${documentId}/extraction/requeue`, { method: 'POST' });
}

export async function bulkDocuments(body: DocumentBulkRequest): Promise<{ affected: number }> {
  return apiRequest(`/documents/bulk`, { method: 'POST', body: JSON.stringify(body) });
}

export async function moveDocuments(body: MoveDocumentsRequest): Promise<MoveDocumentsResponse> {
  return apiRequest<MoveDocumentsResponse>('/documents/move', {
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
  const response = await fetch(`${apiClientBaseUrl()}/documents${qs ? `?${qs}` : ''}`, {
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

