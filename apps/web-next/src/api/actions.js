// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Mutations against the Docuvate API. Every human decision is persisted; the caller reloads the
 * document afterwards so the screen shows what the server stored. */
import { api } from './client.js';

export async function uploadFile(file, folderId) {
  const form = new FormData();
  form.append('file', file, file.name);
  const qs = folderId && folderId !== 'all' ? `?folderId=${encodeURIComponent(folderId)}` : '';
  return api(`/documents${qs}`, { method: 'POST', body: form });
}

export function confirmField(docId, apiKey, value) {
  return api(`/documents/${docId}/field-confirmations`, { method: 'POST', body: { fieldKey: apiKey, value: String(value ?? '') } });
}

/** Writes one field into the document's extraction fields; the API records it as a correction.
 * The API replaces the whole list, so it is built from the stored fields and never from what the
 * screen happened to load: a missing entry would delete that value, confirmed or not. */
export async function writeField(doc, apiKey, value, userConfirmed) {
  const stored = await api(`/documents/${doc.id}`);
  const current = stored.extraction?.fields ?? [];
  const next = current.some((f) => f.key === apiKey)
    ? current.map((f) => (f.key === apiKey ? { ...f, value: String(value ?? ''), userConfirmed } : f))
    : [...current, { key: apiKey, value: String(value ?? ''), userConfirmed }];
  return api(`/documents/${doc.id}`, { method: 'PATCH', body: { extractionFields: next } });
}

export function patchDocument(docId, body) {
  return api(`/documents/${docId}`, { method: 'PATCH', body });
}

export function requeue(docId) {
  return api(`/documents/${docId}/extraction/requeue`, { method: 'POST' });
}

export function publishRows(schemaId, documentIds) {
  return api(`/extraction-schemas/${schemaId}/data/publish`, { method: 'POST', body: { documentIds } });
}

export function addLabel(docId, tagId) {
  return api(`/documents/${docId}/tags/${tagId}`, { method: 'POST' });
}

export function removeLabel(docId, tagId) {
  return api(`/documents/${docId}/tags/${tagId}`, { method: 'DELETE' });
}

export function moveDocuments(documentIds, folderId) {
  return api('/documents/move', { method: 'POST', body: { documentIds, folderId: folderId === 'all' ? null : folderId } });
}

export function createFolder(name, parentId) {
  return api('/folders', { method: 'POST', body: { name, parentId: parentId && parentId !== 'all' ? parentId : null } });
}

export function decideDuplicateSet(setId, action) {
  return api(`/duplicate-sets/${setId}/${action === 'archive' ? 'archive' : 'dismiss'}`, { method: 'POST' });
}

export function createLabel(name) {
  return api('/tags', { method: 'POST', body: { name } });
}

export function patchSettings(body) {
  return api('/settings', { method: 'PATCH', body });
}

export function createSchema(body) {
  return api('/extraction-schemas', { method: 'POST', body });
}

export function patchSchema(id, body) {
  return api(`/extraction-schemas/${id}`, { method: 'PATCH', body });
}

export function publishSchema(id, note) {
  return api(`/extraction-schemas/${id}/publish`, { method: 'POST', body: note ? { note } : {} });
}

export function activateSchemaVersion(id, version) {
  return api(`/extraction-schemas/${id}/activate`, { method: 'POST', body: { version } });
}

/* Marketplace: schemas and label sets */
export function getMarketplace() {
  return api('/marketplace');
}

export function adoptLabelSet(id, labels) {
  return api(`/marketplace/label-sets/${encodeURIComponent(id)}/adopt`, { method: 'POST', body: labels ? { labels } : {} });
}

export function submitToMarketplace(body) {
  return api('/marketplace/submissions', { method: 'POST', body });
}

export function myMarketplaceSubmissions() {
  return api('/marketplace/submissions/mine');
}

export function pendingMarketplaceSubmissions() {
  return api('/marketplace/submissions/pending');
}

export function reviewMarketplaceSubmission(id, decision, note) {
  return api(`/marketplace/submissions/${id}/review`, { method: 'POST', body: { decision, note } });
}

export function patchLabel(id, body) {
  return api(`/tags/${id}`, { method: 'PATCH', body });
}

export function listTags() {
  return api('/tags');
}
