// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useCallback, useState } from 'react';

const OPEN_KEY = 'docuvate.editor.structurePane.open';
const WIDTH_KEY = 'docuvate.editor.structurePane.width';
export const STRUCTURE_PANE_MIN_PX = 240;
export const STRUCTURE_PANE_MAX_PX = 520;
const STRUCTURE_PANE_DEFAULT_PX = 320;
const STRUCTURE_PANE_MEDIUM_DEFAULT_PX = 280;
const WIDE_EDITOR_MEDIA_QUERY = '(min-width: 1600px)';

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the in-memory value still applies */
  }
}

function clampStructurePaneWidth(px: number): number {
  return Math.round(Math.min(STRUCTURE_PANE_MAX_PX, Math.max(STRUCTURE_PANE_MIN_PX, px)));
}

function initialWidth(): number {
  const stored = Number(read(WIDTH_KEY));
  if (Number.isFinite(stored) && stored > 0) return clampStructurePaneWidth(stored);
  // Until the person chooses, medium-wide screens leave more room for the document.
  const wide =
    typeof window.matchMedia === 'function' && window.matchMedia(WIDE_EDITOR_MEDIA_QUERY).matches;
  return wide ? STRUCTURE_PANE_DEFAULT_PX : STRUCTURE_PANE_MEDIUM_DEFAULT_PX;
}

export interface StructurePaneState {
  open: boolean;
  width: number;
  toggle: () => void;
  /** Live width while dragging; nothing is stored until {@link commitWidth}. */
  setWidth: (px: number) => void;
  commitWidth: () => void;
}

/** Editor structure pane (left of the document): visibility and width, remembered per browser. */
export function useStructurePane(): StructurePaneState {
  const [open, setOpen] = useState(() => read(OPEN_KEY) !== '0');
  const [width, setWidthState] = useState(initialWidth);
  const toggle = useCallback(() => {
    setOpen((current) => {
      write(OPEN_KEY, current ? '0' : '1');
      return !current;
    });
  }, []);
  const setWidth = useCallback((px: number) => {
    setWidthState(clampStructurePaneWidth(px));
  }, []);
  const commitWidth = useCallback(() => {
    setWidthState((current) => {
      write(WIDTH_KEY, String(current));
      return current;
    });
  }, []);
  return { open, width, toggle, setWidth, commitWidth };
}
