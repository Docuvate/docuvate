// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect } from 'react';

import { useTableStructureEditorContext } from './TableStructureEditorContext';

interface TableOverlayCellBridgeProps {
  cell: { row: number; col: number } | null;
  /** Shift-click on the PDF extends the merge/select range from the anchor. */
  extend?: boolean;
}

/** Keeps the structure editor selection in sync with the cell tapped on the PDF. */
export function TableOverlayCellBridge({ cell, extend = false }: TableOverlayCellBridgeProps) {
  const editor = useTableStructureEditorContext();
  useEffect(() => {
    if (!editor) return;
    if (!cell) {
      editor.setAnchor(null);
      editor.setExtent(null);
      return;
    }
    if (extend && editor.anchor) {
      editor.setExtent(cell);
      return;
    }
    editor.setAnchor(cell);
    editor.setExtent(null);
  }, [cell, editor, extend]);
  return null;
}
