// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { buildInfo } from './build-info.js';

describe('buildInfo', () => {
  it('shows the release tag and the commit of the image', () => {
    expect(buildInfo({ DOCUVATE_VERSION: 'v1.2.3', DOCUVATE_REVISION: 'abc123' })).toEqual({
      version: '1.2.3',
      revision: 'abc123',
    });
  });

  it('falls back to the package version and no commit when the image sets neither', () => {
    const info = buildInfo({ DOCUVATE_VERSION: '', DOCUVATE_REVISION: ' ' });
    expect(info.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(info.revision).toBeNull();
  });
});
