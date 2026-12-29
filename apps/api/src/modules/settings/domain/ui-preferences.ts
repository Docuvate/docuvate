// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export const THEME_PREFERENCES = ['light', 'dark', 'system'] as const;
type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const UI_LOCALES = ['de', 'en'] as const;
type UiLocale = (typeof UI_LOCALES)[number];

/** The views on the documents, as the switch in the web app names them. */
export const DOCUMENTS_VIEWS = ['list', 'folders', 'data', 'deadlines'] as const;
export type DocumentsView = (typeof DOCUMENTS_VIEWS)[number];

export function isDocumentsView(value: unknown): value is DocumentsView {
  return DOCUMENTS_VIEWS.some((item) => item === value);
}

/** How labels, schemas and connectors are shown. */
export const LIST_VIEWS = ['cards', 'list'] as const;
export type ListView = (typeof LIST_VIEWS)[number];

export function isListView(value: unknown): value is ListView {
  return LIST_VIEWS.some((item) => item === value);
}

/** Where a connector stands: it fetches documents (source), passes them on (sink), or both. */
export const CONNECTOR_SIDES = ['source', 'sink'] as const;
export type ConnectorSide = (typeof CONNECTOR_SIDES)[number];

export function isThemePreference(value: string): value is ThemePreference {
  for (const item of THEME_PREFERENCES) {
    if (item === value) {
      return true;
    }
  }
  return false;
}

export function isUiLocale(value: string): value is UiLocale {
  for (const item of UI_LOCALES) {
    if (item === value) {
      return true;
    }
  }
  return false;
}

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';
