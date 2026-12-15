// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createContext, useContext } from 'react';

/** DOM node of the header's action slot; pages portal their ribbon groups into it. */
export const AppRibbonSlotContext = createContext<HTMLElement | null>(null);

/** First ribbon row: the editor's tabs (left) and view switches (right). */
export const AppRibbonTabsSlotContext = createContext<HTMLElement | null>(null);

/** Tools of the active tab, first group of the band. Empty unless the tab has tools. */
export const AppRibbonContextSlotContext = createContext<HTMLElement | null>(null);

export function useAppRibbonSlot(): HTMLElement | null {
  return useContext(AppRibbonSlotContext);
}

export function useAppRibbonContextSlot(): HTMLElement | null {
  return useContext(AppRibbonContextSlotContext);
}

export function useAppRibbonTabsSlot(): HTMLElement | null {
  return useContext(AppRibbonTabsSlotContext);
}

/** Row above the tabs: the open document's title, like an editor's title bar. */
export const AppRibbonTitleSlotContext = createContext<HTMLElement | null>(null);

export function useAppRibbonTitleSlot(): HTMLElement | null {
  return useContext(AppRibbonTitleSlotContext);
}
