// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { StructuringAspect } from './structuringAspects';

/**
 * Header is global navigation. The second ribbon row is a primary mode.
 * The third row lists only the tools that mode needs, and is absent otherwise.
 * Choosing Text changes the document stage. Labels are not a Struktur primary.
 */
export const STRUCTURING_PRIMARIES = ['text', 'image', 'table', 'layout', 'fields'] as const;
export type StructuringPrimary = (typeof STRUCTURING_PRIMARIES)[number];

export type StructuringContext = 'text' | 'image' | 'table' | 'layout';

export interface StructuringCommand {
  primary: StructuringPrimary;
  /** What replaces the document surface. */
  stage: 'text' | 'page';
  /** Third-row tools. Null means the row stays hidden. */
  context: StructuringContext | null;
  /** Layout side tab to open with the mode. */
  layoutTab: 'tables' | 'fields' | null;
  /** Inspector/gallery surface. Null leaves the gallery closed. */
  inspector: 'fields' | null;
}

type ContextToolId =
  | 'edit-text'
  | 'save-text'
  | 'pointer'
  | 'text-select'
  | 'region'
  | 'overlay'
  | 'image-mark'
  | 'image-meta';

type ContextToolReason = 'clean' | 'no-regions' | 'shell';

interface ContextTool {
  id: ContextToolId;
  enabled: boolean;
  reason: ContextToolReason | null;
}

/** Aspect ids match URL/query and ribbon tabs; legacy aliases resolve in documentDetailUrl. */
export function primaryForAspect(aspect: StructuringAspect): StructuringPrimary {
  switch (aspect) {
    case 'text':
      return 'text';
    case 'image':
      return 'image';
    case 'table':
      return 'table';
    case 'layout':
      return 'layout';
    case 'fields':
      return 'fields';
    default: {
      const never: never = aspect;
      return never;
    }
  }
}

export function aspectForPrimary(primary: StructuringPrimary): StructuringAspect {
  switch (primary) {
    case 'text':
      return 'text';
    case 'image':
      return 'image';
    case 'table':
      return 'table';
    case 'layout':
      return 'layout';
    case 'fields':
      return 'fields';
    default: {
      const never: never = primary;
      return never;
    }
  }
}

export function commandForPrimary(primary: StructuringPrimary): StructuringCommand {
  switch (primary) {
    case 'text':
      return { primary, stage: 'text', context: 'text', layoutTab: null, inspector: null };
    case 'image':
      return { primary, stage: 'page', context: 'image', layoutTab: null, inspector: null };
    case 'table':
      return { primary, stage: 'page', context: 'table', layoutTab: 'tables', inspector: null };
    case 'layout':
      return { primary, stage: 'page', context: 'layout', layoutTab: null, inspector: null };
    case 'fields':
      return { primary, stage: 'page', context: null, layoutTab: 'fields', inspector: 'fields' };
    default: {
      const never: never = primary;
      return never;
    }
  }
}

export function contextToolsFor(
  primary: StructuringPrimary | null,
  evidence: { textDirty: boolean; hasOverlays: boolean }
): readonly ContextTool[] {
  if (primary === null) return [];
  const command = commandForPrimary(primary);
  switch (command.context) {
    case null:
      return [];
    case 'text':
      return [
        { id: 'edit-text', enabled: true, reason: null },
        {
          id: 'save-text',
          enabled: evidence.textDirty,
          reason: evidence.textDirty ? null : 'clean',
        },
      ];
    case 'image':
      // Bild mark/meta stay hidden until image regions ship — no disabled stubs.
      return [];
    case 'table':
      return evidence.hasOverlays
        ? [{ id: 'overlay', enabled: true, reason: null }]
        : [];
    case 'layout': {
      const tools: ContextTool[] = [
        { id: 'pointer', enabled: true, reason: null },
        { id: 'text-select', enabled: true, reason: null },
        { id: 'region', enabled: true, reason: null },
      ];
      if (evidence.hasOverlays) {
        tools.push({ id: 'overlay', enabled: true, reason: null });
      }
      return tools;
    }
    default: {
      const never: never = command.context;
      return never;
    }
  }
}
