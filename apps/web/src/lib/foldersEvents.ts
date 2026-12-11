// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

export const FOLDERS_CHANGED = 'docuvate:folders-changed';

/** Tells views that show the folder tree (e.g. the sidebar) to reload after a structure change. */
export function notifyFoldersChanged(): void {
  window.dispatchEvent(new CustomEvent(FOLDERS_CHANGED));
}
