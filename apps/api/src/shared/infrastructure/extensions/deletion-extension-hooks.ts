// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';

/** What is about to be deleted. Deleting a schema takes its published revisions with it. */
export type DeletionTarget =
  | { kind: 'documents'; userId: string; documentIds: readonly string[] }
  | { kind: 'schema'; userId: string; schemaId: string }
  /** With its subfolders; the documents inside stay and are in no folder afterwards. */
  | { kind: 'folder'; userId: string; folderId: string };

export type BeforeDeletionHook = (target: DeletionTarget) => Promise<void>;

/**
 * Seam for extensions (see docs/extensions.md): hooks run before the first change of a deletion and
 * may throw to refuse it. Without an extension nothing is registered.
 */
@Injectable()
export class DeletionExtensionHooks {
  private readonly hooks: BeforeDeletionHook[] = [];

  addBeforeDeletionHook(hook: BeforeDeletionHook): void {
    this.hooks.push(hook);
  }

  async beforeDeletion(target: DeletionTarget): Promise<void> {
    for (const hook of this.hooks) await hook(target);
  }
}
