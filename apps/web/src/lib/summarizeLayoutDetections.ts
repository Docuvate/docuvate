// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { LayoutOverlayRegion } from './layoutOverlayModel';

export interface LayoutDetectionSummary {
  tables: number;
  headings: number;
  fields: number;
  total: number;
}

/** Counts visible structure overlays (tables / headings / fields), not body OCR. */
export function summarizeLayoutDetections(
  overlays: readonly LayoutOverlayRegion[]
): LayoutDetectionSummary {
  let tables = 0;
  let headings = 0;
  let fields = 0;
  for (const overlay of overlays) {
    switch (overlay.kind) {
      case 'table':
        tables += 1;
        break;
      case 'heading':
        headings += 1;
        break;
      case 'field':
        fields += 1;
        break;
      case 'text':
        break;
      default: {
        const never: never = overlay.kind;
        void never;
        break;
      }
    }
  }
  return { tables, headings, fields, total: tables + headings + fields };
}
