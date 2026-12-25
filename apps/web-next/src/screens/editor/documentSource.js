// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { NoPreviewError, loadLayout, loadPages } from '../../editor/documentLayout.js';
import { buildObjects } from '../../editor/objects.js';
import { Icon, html } from '../../lib/html.js';

/* The real original and its structure: pages rendered from the stored file, objects from the
 * layout IR plus located field values. One geometry (page-relative 0..1) for render, hit test and
 * editing. */
export function useDocumentSource(doc, page, dismissed) {
  const [src, setSrc] = useState({ status: 'loading', count: doc.pages || 1 });
  const [ir, setIr] = useState(null);
  const [img, setImg] = useState(null);
  const pagesRef = useRef(null);
  // Office files get their page view during the analysis, so a new preview loads the pages again.
  const preview = !!doc.api?.previewAvailable;
  useEffect(() => {
    let alive = true;
    pagesRef.current = null;
    setSrc((s) => ({ ...s, status: 'loading' }));
    loadPages(doc)
      .then((pages) => {
        if (!alive) return;
        pagesRef.current = pages;
        setSrc({ status: 'ready', count: pages.count });
      })
      .catch(
        (e) =>
          alive &&
          setSrc((s) => ({ ...s, status: e instanceof NoPreviewError ? 'no-preview' : 'error' }))
      );
    return () => {
      alive = false;
    };
  }, [doc.id, preview]);
  // The recognized layout arrives with the analysis; the pages stay on screen.
  const analysed = !['uploaded', 'queued', 'processing'].includes(doc.state);
  useEffect(() => {
    let alive = true;
    loadLayout(doc.id).then((next) => alive && setIr(next));
    return () => {
      alive = false;
    };
  }, [doc.id, analysed]);
  const objs = useMemo(() => buildObjects(ir, doc, dismissed), [ir, doc.fields, dismissed]);
  useEffect(() => {
    let alive = true;
    const pages = pagesRef.current;
    if (!pages) return undefined;
    pages
      .page(page)
      .then((p) => alive && setImg(p))
      .catch(() => alive && setImg(null));
    return () => {
      alive = false;
    };
  }, [src.status, page, doc.id]);
  const thumb = useCallback((n) => pagesRef.current.thumb(n), [src.status, doc.id]);
  return { ...src, ir, objs, img, thumb };
}

export const PageWait = ({ doc, status }) =>
  html`<div class="pg-wait">${status === 'loading' || status === 'ready' ? 'Seite wird geladen …' : html`<div style=${{ textAlign: 'center' }}><p style=${{ margin: '0 0 var(--dv-space-xs)' }}>${status === 'no-preview' ? 'Für diese Datei gibt es noch keine Seitenansicht.' : 'Das Original konnte nicht geladen werden.'}</p><a class="btn sm" href=${`/api/v1/documents/${doc.id}/content`} download=${doc.file}><${Icon} n="download" s=${14} />Original herunterladen</a></div>`}</div>`;
