// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useAppRibbonSlot, useAppRibbonTabsSlot } from './appRibbonContext';

/**
 * Contextual actions of the current screen, rendered into the second header row. Pages own their
 * groups (so actions keep their page context, e.g. the upload target); the shell owns the layout.
 */
export function AppRibbon({ children }: { children: ReactNode }) {
  const slot = useAppRibbonSlot();
  return slot ? createPortal(children, slot) : null;
}

/** Tabs of the ribbon (first row). The active tab decides which tools the band shows. */
export function AppRibbonTabs({ children }: { children: ReactNode }) {
  const slot = useAppRibbonTabsSlot();
  return slot ? createPortal(children, slot) : null;
}

/**
 * What a group holds. The ribbon always reads navigate → act → view → output: where you are, what
 * you can do here, how the screen is shown, and what leaves the app. The part from the group marked
 * `align="end"` sits at the right edge, so actions and view controls never interleave.
 */
type RibbonGroupKind = 'navigate' | 'act' | 'view' | 'output';

export function RibbonGroup({
  label,
  kind = 'act',
  align,
  order,
  showCaption = true,
  children,
}: {
  /** Visible caption where space permits; always the group's accessible name. */
  label: string;
  kind?: RibbonGroupKind;
  /** Start the right-aligned part of the ribbon at this group. */
  align?: 'end';
  /** Position among groups portalled by different components of one screen. */
  order?: number;
  /** Omit the visible caption when the parent tab already names this band. */
  showCaption?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`ribbon-group ribbon-group--${kind}${align === 'end' ? ' ribbon-group--end' : ''}`}
      role="group"
      aria-label={label}
      style={order === undefined ? undefined : { order }}
    >
      {showCaption ? (
        <span className="ribbon-group-label" aria-hidden>
          {label}
        </span>
      ) : null}
      <div className="ribbon-group-items">{children}</div>
    </div>
  );
}
