// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect } from 'react';

import type { DocumentEditorTool } from './DocumentToolRail';
import type { DocumentSelectionDraft } from './DocumentSelectionLayer';

interface LayoutWorkspaceKeyboardArgs {
  editorTool: DocumentEditorTool;
  pdfOverlayCount: number;
  selectionDraft: DocumentSelectionDraft | null;
  reanchorFieldKey: string | null;
  selectionMarkTableEnabled: boolean;
  setActiveOverlayId: (id: string | null) => void;
  setSelectionDraft: (draft: DocumentSelectionDraft | null) => void;
  setEditorTool: (tool: DocumentEditorTool) => void;
  setReanchorFieldKey: (key: string | null) => void;
  setOverlayEnabled: (update: boolean | ((enabled: boolean) => boolean)) => void;
  markTableFromSelection: () => void;
  onReanchorEnter: () => void;
  clearTableSelection?: () => void;
}

function escapeShouldDeferToPopover(): boolean {
  return Boolean(
    document.querySelector(
      '.combobox--open, [data-radix-popper-content-wrapper], .popover-surface[data-state="open"]'
    )
  );
}

/** Page shortcuts: Escape clears, V/B/T/G/H tools, O overlay, M mark table, Enter reanchor. */
export function useDocumentLayoutWorkspaceKeyboard(args: LayoutWorkspaceKeyboardArgs): void {
  const {
    editorTool,
    pdfOverlayCount,
    selectionDraft,
    reanchorFieldKey,
    selectionMarkTableEnabled,
    setActiveOverlayId,
    setSelectionDraft,
    setEditorTool,
    setReanchorFieldKey,
    setOverlayEnabled,
    markTableFromSelection,
    onReanchorEnter,
    clearTableSelection,
  } = args;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (escapeShouldDeferToPopover()) {
          return;
        }
        setActiveOverlayId(null);
        setSelectionDraft(null);
        setReanchorFieldKey(null);
        clearTableSelection?.();
        setEditorTool('select');
        return;
      }

      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) {
          return;
        }
      }
      if (event.key === 'v' || event.key === 'V') {
        setReanchorFieldKey(null);
        setEditorTool('select');
        return;
      }
      if (event.key === 'b' || event.key === 'B') {
        setReanchorFieldKey(null);
        setEditorTool('box');
        return;
      }
      if (event.key === 't' || event.key === 'T') {
        setReanchorFieldKey(null);
        setEditorTool('text');
        return;
      }
      if (event.key === 'g' || event.key === 'G') {
        setReanchorFieldKey(null);
        setEditorTool('table');
        return;
      }
      if (event.key === 'h' || event.key === 'H') {
        setReanchorFieldKey(null);
        setEditorTool('pan');
        return;
      }
      if ((event.key === 'o' || event.key === 'O') && pdfOverlayCount > 0) {
        event.preventDefault();
        setOverlayEnabled((enabled) => !enabled);
        return;
      }
      if (
        (event.key === 'm' || event.key === 'M') &&
        selectionDraft &&
        !reanchorFieldKey &&
        selectionMarkTableEnabled
      ) {
        event.preventDefault();
        markTableFromSelection();
        return;
      }
      if (event.key === 'Enter' && selectionDraft && reanchorFieldKey) {
        event.preventDefault();
        onReanchorEnter();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
    };
  }, [
    clearTableSelection,
    editorTool,
    markTableFromSelection,
    onReanchorEnter,
    pdfOverlayCount,
    reanchorFieldKey,
    selectionDraft,
    selectionMarkTableEnabled,
    setActiveOverlayId,
    setEditorTool,
    setOverlayEnabled,
    setReanchorFieldKey,
    setSelectionDraft,
  ]);
}
