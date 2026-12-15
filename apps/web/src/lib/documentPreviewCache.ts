// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Recently viewed originals; enough to flip between a few documents without refetching. */
const MAX_CACHED_DOCUMENTS = 6;
const bufferByDocumentId = new Map<string, ArrayBuffer>();
const inFlight = new Map<string, Promise<ArrayBuffer>>();

function remember(documentId: string, buffer: ArrayBuffer): void {
  bufferByDocumentId.delete(documentId);
  bufferByDocumentId.set(documentId, buffer);
  while (bufferByDocumentId.size > MAX_CACHED_DOCUMENTS) {
    const oldest = bufferByDocumentId.keys().next().value;
    if (oldest === undefined) break;
    bufferByDocumentId.delete(oldest);
  }
}

/**
 * Bytes of a document's original (or stored preview). Concurrent callers share one request;
 * failures and empty bodies are never cached, so the next call tries again.
 */
export async function fetchDocumentPreviewBuffer(
  documentId: string,
  fetchBlob: () => Promise<Blob>
): Promise<ArrayBuffer> {
  const cached = bufferByDocumentId.get(documentId);
  // A buffer handed to a worker without copying is detached (byteLength 0): fetch again.
  if (cached && cached.byteLength > 0) {
    remember(documentId, cached);
    return cached;
  }
  const pending = inFlight.get(documentId);
  if (pending) return pending;
  const request = (async () => {
    const buffer = await (await fetchBlob()).arrayBuffer();
    if (buffer.byteLength > 0) remember(documentId, buffer);
    return buffer;
  })().finally(() => {
    inFlight.delete(documentId);
  });
  inFlight.set(documentId, request);
  return request;
}

/** Test hook. */
export function clearDocumentPreviewCache(): void {
  bufferByDocumentId.clear();
  inFlight.clear();
}
