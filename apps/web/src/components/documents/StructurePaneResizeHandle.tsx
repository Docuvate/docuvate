// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import {
  STRUCTURE_PANE_MAX_PX,
  STRUCTURE_PANE_MIN_PX,
  type StructurePaneState,
} from '../../lib/useStructurePane';

const KEY_STEP_PX = 16;

/** Drag or arrow keys change the structure pane width; the width is stored when the drag ends. */
export function StructurePaneResizeHandle({ pane }: { pane: StructurePaneState }) {
  const { t } = useTranslation();
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);
  if (!pane.open) return null;

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startWidth: pane.width };
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    pane.setWidth(drag.current.startWidth + event.clientX - drag.current.startX);
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    drag.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    pane.commitWidth();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    pane.setWidth(pane.width + (event.key === 'ArrowLeft' ? -KEY_STEP_PX : KEY_STEP_PX));
    pane.commitWidth();
  }

  return (
    <button
      type="button"
      className="structure-pane-resize"
      aria-label={t('documents.structurePaneResize')}
      title={`${t('documents.structurePaneResize')}: ${String(pane.width)} px (${String(STRUCTURE_PANE_MIN_PX)}–${String(STRUCTURE_PANE_MAX_PX)})`}
      data-testid="structure-pane-resize"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    />
  );
}
