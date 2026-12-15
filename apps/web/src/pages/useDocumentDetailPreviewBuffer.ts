// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useState } from 'react';

import { fetchDocumentContentBlob, fetchDocumentPreviewBlob } from '../lib/api';
import { fetchDocumentPreviewBuffer } from '../lib/documentPreviewCache';

type DocumentPreviewFetchState = 'idle' | 'loading' | 'ready' | 'missing';

/** Waits between attempts; a single dropped request (e.g. during a deploy) must not end in "not available". */
const RETRY_DELAYS_MS = [800, 2500];

async function fetchWithRetry(
  load: () => Promise<ArrayBuffer>,
  isCancelled: () => boolean
): Promise<ArrayBuffer> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const buffer = await load();
      if (buffer.byteLength > 0 || attempt >= RETRY_DELAYS_MS.length) return buffer;
    } catch (err) {
      if (attempt >= RETRY_DELAYS_MS.length || isCancelled()) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    if (isCancelled()) throw new Error('cancelled');
  }
}

/** Fetch PDF/image preview bytes for the document detail viewer. */
export function useDocumentDetailPreviewBuffer(
  documentId: string | undefined,
  previewMime: string | undefined,
  previewAvailable: boolean
): { previewData: ArrayBuffer | null; previewFetchState: DocumentPreviewFetchState } {
  const [previewData, setPreviewData] = useState<ArrayBuffer | null>(null);
  const [previewFetchState, setPreviewFetchState] = useState<DocumentPreviewFetchState>('idle');

  useEffect(() => {
    if (!documentId || !previewMime) {
      setPreviewFetchState('idle');
      return undefined;
    }
    const wantsStoredPdf = previewAvailable;
    const wantsPdf = previewMime === 'application/pdf' || wantsStoredPdf;
    const wantsImage = previewMime.startsWith('image/');
    if (!wantsPdf && !wantsImage) {
      setPreviewFetchState('idle');
      return undefined;
    }

    let cancelled = false;
    setPreviewFetchState('loading');
    setPreviewData(null);
    const fetchBlob = () =>
      wantsStoredPdf ? fetchDocumentPreviewBlob(documentId) : fetchDocumentContentBlob(documentId);
    void fetchWithRetry(
      () => fetchDocumentPreviewBuffer(documentId, fetchBlob),
      () => cancelled
    )
      .then((buffer) => {
        if (cancelled) return;
        if (buffer.byteLength > 0) {
          setPreviewData(buffer);
          setPreviewFetchState('ready');
        } else {
          setPreviewData(null);
          setPreviewFetchState('missing');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewData(null);
          setPreviewFetchState('missing');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [documentId, previewAvailable, previewMime]);

  return { previewData, previewFetchState };
}
