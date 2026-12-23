// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Real document pages for the editor: the original rendered by pdf.js, or the image itself. */
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import { api } from '../api/client.js';
import { decodeText, paginateText, renderTextPage } from './textPages.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const RENDER_WIDTH_PX = 1400;
const THUMB_WIDTH_PX = 320;

const TEXT_MIMES = new Set(['text/plain', 'text/markdown', 'text/csv']);

/** The file type has no page view (yet); the original can still be downloaded. */
export class NoPreviewError extends Error {}

/** Page images, small previews (data URLs) and aspect ratios of a document's original. */
export async function loadPages(doc) {
  if (doc.mime?.startsWith('image/')) {
    const res = await api(`/documents/${doc.id}/content`, { raw: true });
    const url = URL.createObjectURL(await res.blob());
    const ratio = await new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im.naturalHeight / im.naturalWidth || 1.414);
      im.onerror = () => resolve(1.414);
      im.src = url;
    });
    const page = async () => ({ src: url, ratio });
    return { count: 1, page, thumb: page };
  }
  const hasPreview = !!doc.api?.previewAvailable;
  if (!hasPreview && TEXT_MIMES.has(doc.mime)) {
    const res = await api(`/documents/${doc.id}/content`, { raw: true });
    const pages = paginateText(decodeText(new Uint8Array(await res.arrayBuffer())));
    const cache = new Map();
    const page = async (n) => {
      if (!cache.has(n)) cache.set(n, renderTextPage(pages[n - 1] ?? [], RENDER_WIDTH_PX));
      return cache.get(n);
    };
    return { count: pages.length, page, thumb: page };
  }
  if (!hasPreview && doc.mime !== 'application/pdf') throw new NoPreviewError();
  const path = hasPreview ? 'preview' : 'content';
  const res = await api(`/documents/${doc.id}/${path}`, { raw: true });
  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(await res.arrayBuffer()),
    // No eval-based font compilation: works under a strict Content-Security-Policy.
    isEvalSupported: false,
  }).promise;
  const cache = new Map();
  /** Each page and size is rendered once; asking again while it renders gets the same result. */
  const render = (n, width, type) => {
    const key = `${n}:${width}`;
    if (!cache.has(key)) {
      const image = (async () => {
        const pg = await pdf.getPage(n);
        const base = pg.getViewport({ scale: 1 });
        const viewport = pg.getViewport({ scale: width / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await pg.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        return { src: canvas.toDataURL(type, 0.85), ratio: viewport.height / viewport.width };
      })();
      image.catch(() => cache.delete(key));
      cache.set(key, image);
    }
    return cache.get(key);
  };
  return {
    count: pdf.numPages,
    page: (n) => render(n, RENDER_WIDTH_PX, 'image/png'),
    thumb: (n) => render(n, THUMB_WIDTH_PX, 'image/jpeg'),
  };
}

export async function loadLayout(docId) {
  try {
    return await api(`/documents/${docId}/layout-ir`);
  } catch {
    return null;
  }
}
