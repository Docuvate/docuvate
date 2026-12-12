// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { useViewportMaxWidth } from './useViewportMaxWidth';

const STORAGE_KEY = 'docuvate.sidebar.collapsed';
const EDITOR_STORAGE_KEY = 'docuvate.sidebar.editorCollapsed';
/** Below this width the editor needs the room more than labelled navigation does. */
const EDITOR_COMPACT_MAX_WIDTH = 1439;
const EDITOR_ROUTE = /^\/(documents|review)\/[^/]+/;

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === null ? fallback : stored === '1';
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean): void {
  try {
    window.localStorage.setItem(key, value ? '1' : '0');
  } catch {
    /* storage unavailable: keep the in-memory state */
  }
}

/**
 * Docked sidebar state (icon rail vs. labelled); remembered per browser, never required.
 * The document editor on mid-width screens keeps its own state, collapsed by default,
 * so the document gets the width; expanding it there is remembered separately.
 */
export function useSidebarCollapsed(): [boolean, () => void] {
  const { pathname } = useLocation();
  const compact = useViewportMaxWidth(EDITOR_COMPACT_MAX_WIDTH);
  const editorScope = compact && EDITOR_ROUTE.test(pathname);
  const [collapsed, setCollapsed] = useState(() => readFlag(STORAGE_KEY, false));
  const [editorCollapsed, setEditorCollapsed] = useState(() => readFlag(EDITOR_STORAGE_KEY, true));
  const toggle = useCallback(() => {
    if (editorScope) {
      setEditorCollapsed((current) => {
        writeFlag(EDITOR_STORAGE_KEY, !current);
        return !current;
      });
      return;
    }
    setCollapsed((current) => {
      writeFlag(STORAGE_KEY, !current);
      return !current;
    });
  }, [editorScope]);
  return [editorScope ? editorCollapsed : collapsed, toggle];
}
