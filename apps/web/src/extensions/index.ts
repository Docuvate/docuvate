// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import configured from '@docuvate/web-extension';

import type { ExtensionDocumentPanel, WebExtension } from './types';

/** Inspector tab id of an extension panel. */
export type ExtensionPanelTab = `ext:${string}`;

const extension: WebExtension = configured;

export const extensionRoutes = extension.routes ?? [];
export const extensionNavItems = extension.navItems ?? [];
export const extensionSettingsTabs = extension.settingsTabs ?? [];
export const extensionDocumentPanels = extension.documentPanels ?? [];
const extensionTranslations = extension.translations ?? {};

export function extensionPanelTab(panel: ExtensionDocumentPanel): ExtensionPanelTab {
  return `ext:${panel.id}`;
}

export function findExtensionPanel(tab: string): ExtensionDocumentPanel | undefined {
  return extensionDocumentPanels.find((panel) => extensionPanelTab(panel) === tab);
}

export function isExtensionPanelTab(value: string): value is ExtensionPanelTab {
  return findExtensionPanel(value) !== undefined;
}

/** Extension nav entries are active on their path and below it. */
export function extensionPathActive(to: string, pathname: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

/** Add extension translations; existing core keys are never overwritten. */
export function registerExtensionTranslations(i18n: {
  addResourceBundle: (
    lng: string,
    ns: string,
    resources: Record<string, unknown>,
    deep: boolean,
    overwrite: boolean
  ) => unknown;
}): void {
  for (const [language, resources] of Object.entries(extensionTranslations)) {
    i18n.addResourceBundle(language, 'translation', resources, true, false);
  }
}
