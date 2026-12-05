// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import type { LayoutOverlayRegion } from './layoutOverlayModel';
import { summarizeLayoutDetections } from './summarizeLayoutDetections';

function overlay(kind: LayoutOverlayRegion['kind']): LayoutOverlayRegion {
  return {
    id: kind,
    page: 1,
    x: 0,
    y: 0,
    width: 0.1,
    height: 0.1,
    kind,
    label: kind,
  };
}

describe('summarizeLayoutDetections', () => {
  it('counts tables headings and fields only', () => {
    expect(
      summarizeLayoutDetections([
        overlay('table'),
        overlay('heading'),
        overlay('field'),
        overlay('text'),
        overlay('table'),
      ])
    ).toEqual({ tables: 2, headings: 1, fields: 1, total: 4 });
  });
});
