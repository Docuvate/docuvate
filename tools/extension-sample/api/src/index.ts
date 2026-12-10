// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * API entry of the sample extension, loaded through DOCUVATE_EXTENSION_PATH.
 * Every export is a Nest module, except the reserved `migrations` export.
 */
export { SampleExtensionModule } from './sample-extension.module';
export { migrations } from './migrations';
