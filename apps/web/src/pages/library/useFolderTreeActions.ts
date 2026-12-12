// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { FolderDto } from '@docuvate/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useDocumentUploadContext } from '../../components/upload/documentUploadContext';
import { createFolder, deleteFolder, updateFolder } from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import type { DocumentUploadAssignment } from '../../lib/documentUploadAssignment';
import { findFolder } from '../../lib/ordnerTree';

interface FolderTreeActionsInput {
  folders: FolderDto[];
  /** Reload folders (and counts) after a change. */
  refresh: () => Promise<void>;
  /** Reload the document list, e.g. after a folder with documents was deleted. */
  reloadDocuments: () => void;
  onUploadAssignment?: (assignment: DocumentUploadAssignment) => void;
}

/** Create, rename and delete folders and upload into one, with one error line for the tree. */
export function useFolderTreeActions({
  folders,
  refresh,
  reloadDocuments,
  onUploadAssignment,
}: FolderTreeActionsInput) {
  const { t } = useTranslation();
  const { enqueueFiles } = useDocumentUploadContext();
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, fallbackKey: string) {
    setError(null);
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(formatUserFacingError(err, fallbackKey));
    }
  }

  return {
    error,
    setError,
    onCreateRootFolder: (name: string) =>
      run(() => createFolder({ name, parentId: null }), 'filesystem.createRootFailed'),
    onCreateChildFolder: (args: { parentId: string | null; name: string }) =>
      run(
        () => createFolder({ name: args.name, parentId: args.parentId }),
        'filesystem.createChildFailed'
      ),
    onRenameFolder: (folderId: string, name: string) =>
      run(() => updateFolder(folderId, { name }), 'errors.saveFailed'),
    onDeleteFolder: async (folderId: string) => {
      await run(() => deleteFolder(folderId), 'errors.deleteFailed');
      reloadDocuments();
    },
    onUploadFilesToFolder: (folderId: string, files: FileList) => {
      const label = findFolder(folders, folderId)?.name ?? t('common.folder');
      const assignment: DocumentUploadAssignment = { kind: 'folder', folderId, label };
      onUploadAssignment?.(assignment);
      enqueueFiles(files, assignment);
    },
  };
}
