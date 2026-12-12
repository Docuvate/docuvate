// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { SIDEBAR_GROUPS } from './appNav';

function activeIds(pathname: string, search = ''): string[] {
  return SIDEBAR_GROUPS.flatMap((group) => group.items)
    .filter((item) => item.isActive(pathname, search))
    .map((item) => item.id);
}

describe('sidebar navigation', () => {
  it('marks exactly one entry per main route', () => {
    expect(activeIds('/')).toEqual(['home']);
    expect(activeIds('/inbox')).toEqual(['inbox']);
    expect(activeIds('/documents')).toEqual(['documents']);
    expect(activeIds('/documents/abc')).toEqual(['documents']);
    expect(activeIds('/review')).toEqual(['review']);
    expect(activeIds('/review/abc')).toEqual(['review']);
    expect(activeIds('/documents/duplicates')).toEqual(['duplicates']);
    expect(activeIds('/documents/views')).toEqual(['documents']);
    expect(activeIds('/data/abc')).toEqual(['data']);
    expect(activeIds('/filesystem/folders/1')).toEqual(['documents']);
    expect(activeIds('/filesystem/unassigned')).toEqual(['documents']);
    expect(activeIds('/structure/labels')).toEqual(['labels']);
    expect(activeIds('/structure/recognized-fields')).toEqual(['schemas']);
    expect(activeIds('/schemas/abc')).toEqual(['schemas']);
    expect(activeIds('/settings/connectors')).toEqual(['connectors']);
    expect(activeIds('/settings/admin')).toEqual(['settings']);
  });

  it('marks nothing outside the main areas', () => {
    expect(activeIds('/docs/styles')).toEqual([]);
  });
});
