// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Supported import surface for web extensions: `@docuvate/web/extension`.
 *
 * Extensions import core code only from here. Anything else is internal and may change
 * without notice. Additions are fine; renames and removals need a matching extension update.
 */
export { SettingsSectionLayout } from '../components/settings/SettingsSectionLayout';
export { Button } from '../components/ui/Button';
export { Card } from '../components/ui/Card';
export { apiRequest } from '../lib/api';
export { formatUserFacingError } from '../lib/apiErrors';
export type {
  ExtensionDocumentPanel,
  ExtensionNavItem,
  ExtensionRoute,
  ExtensionSettingsTab,
  ExtensionTranslations,
  WebExtension,
} from './types';
