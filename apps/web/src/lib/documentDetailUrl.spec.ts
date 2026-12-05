// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import {
  documentAspectHref,
  parseDocumentAspectParam,
  parseDocumentDetailsTab,
  withDocumentAspectSearch,
} from './documentDetailUrl';

describe('documentDetailUrl', () => {
  it('prefers aspect= and maps legacy ocr/labels aliases', () => {
    expect(parseDocumentAspectParam('?aspect=layout&tab=fields')).toBe('layout');
    expect(parseDocumentAspectParam('?tab=fields')).toBe('fields');
    expect(parseDocumentAspectParam('?tab=labels')).toBe('fields');
    expect(parseDocumentAspectParam('?aspect=ocr')).toBe('text');
    expect(parseDocumentAspectParam('?aspect=labels')).toBe('fields');
    expect(parseDocumentAspectParam('?aspect=text')).toBe('text');
    expect(parseDocumentAspectParam('?aspect=table')).toBe('table');
    expect(parseDocumentAspectParam('?aspect=fields')).toBe('fields');
    expect(parseDocumentAspectParam('?review=1&aspect=fields')).toBe('fields');
  });

  it('detects details tab without treating it as a Struktur aspect', () => {
    expect(parseDocumentDetailsTab('?aspect=text&tab=details')).toBe(true);
    expect(parseDocumentDetailsTab('?aspect=fields')).toBe(false);
  });

  it('writes canonical aspect ids and drops legacy tab=', () => {
    const next = withDocumentAspectSearch('?review=1&tab=fields', 'text');
    expect(next.get('aspect')).toBe('text');
    expect(next.get('tab')).toBeNull();
    expect(next.get('review')).toBe('1');
  });

  it('builds review deep links into fields', () => {
    expect(documentAspectHref('doc-1', 'fields', { review: true })).toBe(
      '/documents/doc-1?review=1&aspect=fields'
    );
  });
});
