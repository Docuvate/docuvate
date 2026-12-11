// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createContext, useContext } from 'react';

/** Command band of the ribbon; pages portal their ribbon groups into it. */
export const AppRibbonSlotContext = createContext<HTMLElement | null>(null);

/** Mode tools of the current primary; part of the same command band. */
export const AppRibbonContextSlotContext = createContext<HTMLElement | null>(null);

/** Tab row of the ribbon: where you are (area tabs, document title and its tabs). */
export const AppRibbonTabsSlotContext = createContext<HTMLElement | null>(null);

export function useAppRibbonSlot(): HTMLElement | null {
  return useContext(AppRibbonSlotContext);
}

export function useAppRibbonContextSlot(): HTMLElement | null {
  return useContext(AppRibbonContextSlotContext);
}

export function useAppRibbonTabsSlot(): HTMLElement | null {
  return useContext(AppRibbonTabsSlotContext);
}
