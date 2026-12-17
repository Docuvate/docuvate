// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ObjectStorage } from '../../../shared/domain/ports.js';
import type { DocumentEntity } from '../domain/document.entity.js';

/**
 * Removes the stored files of a document whose row is already deleted. Best effort: the database
 * row is the source of truth, so a storage hiccup must not turn a completed deletion into an error
 * (the user would see the document "back" although it is gone). Leftover objects are only logged.
 */
export async function deleteDocumentObjectKeys(
  storage: ObjectStorage,
  doc: Pick<DocumentEntity, 'storageKey' | 'previewStorageKey' | 'archivedStorageKey'>
): Promise<void> {
  const keys = [
    doc.storageKey,
    doc.previewStorageKey?.trim(),
    doc.archivedStorageKey?.trim(),
  ].filter((key): key is string => Boolean(key));
  const results = await Promise.allSettled(keys.map((key) => storage.deleteObject(key)));
  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      console.warn('document file not removed from storage', keys[i], result.reason);
    }
  });
}
