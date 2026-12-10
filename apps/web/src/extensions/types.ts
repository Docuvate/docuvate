// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto } from '@docuvate/contracts';
import type { ComponentType, ReactNode } from 'react';

/** A page behind sign-in, rendered inside the app shell. */
export interface ExtensionRoute {
  /** React Router path, for example `/chat` or `/settings/chat`. */
  path: string;
  element: ReactNode;
}

/** An entry in the global header and the narrow-screen drawer, after the core areas. */
export interface ExtensionNavItem {
  to: string;
  labelKey: string;
  icon: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
}

/** A tab in the settings area, after the core tabs and before administration. */
export interface ExtensionSettingsTab {
  to: string;
  labelKey: string;
  /** Active only on the exact path (default false: also on sub-paths). */
  end?: boolean;
}

/** An inspector tab on the document page. */
export interface ExtensionDocumentPanel {
  /** Unique within the extension; the tab is addressable as `?tab=ext:<id>`. */
  id: string;
  labelKey: string;
  render: (props: { document: DocumentDto }) => ReactNode;
}

/** Nested i18next resources per language. Core keys win on conflict, so prefix your keys. */
export type ExtensionTranslations = Partial<Record<'de' | 'en', Record<string, unknown>>>;

/**
 * What a web extension contributes. Docuvate builds it into the bundle when
 * DOCUVATE_WEB_EXTENSION names its entry file; the entry default-exports this object.
 */
export interface WebExtension {
  routes?: readonly ExtensionRoute[];
  navItems?: readonly ExtensionNavItem[];
  settingsTabs?: readonly ExtensionSettingsTab[];
  documentPanels?: readonly ExtensionDocumentPanel[];
  translations?: ExtensionTranslations;
}
