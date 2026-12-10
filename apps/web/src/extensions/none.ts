// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { WebExtension } from './types';

/** Stand-in for `@docuvate/web-extension` when no extension is configured. */
const noExtension: WebExtension = {};

export default noExtension;
