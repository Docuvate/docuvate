// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { StructuringAspect } from './structuringAspects';
import { STRUCTURING_ASPECTS } from './structuringAspects';
import { aspectForPrimary, type StructuringPrimary } from './structuringRibbon';

/** Ribbon mode on `/documents/:id` — query keeps reload stable without nested routes. */
const DOCUMENT_ASPECT_PARAM = 'aspect';

/** Legacy query values still accepted and normalized to current aspects. */
const LEGACY_ASPECT_ALIASES: Record<string, StructuringAspect> = {
  ocr: 'text',
  labels: 'fields',
};

function isAspect(value: string | null): value is StructuringAspect {
  return value !== null && (STRUCTURING_ASPECTS as readonly string[]).includes(value);
}

function resolveAspectParam(raw: string | null): StructuringAspect | null {
  if (isAspect(raw)) return raw;
  if (raw != null && raw in LEGACY_ASPECT_ALIASES) {
    return LEGACY_ASPECT_ALIASES[raw] ?? null;
  }
  return null;
}

/**
 * Read ribbon aspect from the URL.
 * Prefers `aspect=`; accepts legacy `ocr`/`labels` and `tab=labels|fields`.
 */
export function parseDocumentAspectParam(search: string): StructuringAspect | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const fromAspect = resolveAspectParam(params.get(DOCUMENT_ASPECT_PARAM));
  if (fromAspect) return fromAspect;
  const tab = params.get('tab');
  if (tab === 'fields') return 'fields';
  if (tab === 'labels') return 'fields';
  return null;
}

/** Whether `?tab=details` should open the metadata/details chrome. */
export function parseDocumentDetailsTab(search: string): boolean {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  return params.get('tab') === 'details';
}

/** Merge ribbon aspect into existing search (keeps `review`, drops conflicting legacy tab). */
export function withDocumentAspectSearch(
  search: string,
  aspect: StructuringAspect | null
): URLSearchParams {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  if (aspect) {
    params.set(DOCUMENT_ASPECT_PARAM, aspect);
    const tab = params.get('tab');
    if (tab === 'labels' || tab === 'fields') {
      params.delete('tab');
    }
  } else {
    params.delete(DOCUMENT_ASPECT_PARAM);
  }
  return params;
}

export function aspectSearchFromPrimary(primary: StructuringPrimary): StructuringAspect {
  return aspectForPrimary(primary);
}

/** Deep link into a document ribbon aspect (optional review queue entry). */
export function documentAspectHref(
  documentId: string,
  aspect: StructuringAspect,
  options?: { review?: boolean; basePath?: string }
): string {
  const base = options?.basePath ?? `/documents/${documentId}`;
  const params = new URLSearchParams();
  if (options?.review) params.set('review', '1');
  params.set(DOCUMENT_ASPECT_PARAM, aspect);
  return `${base}?${params.toString()}`;
}
