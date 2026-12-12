// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { FolderDto } from '@docuvate/contracts';
import { Files } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import { SavedViewsSidebar } from '../../components/layout/SavedViewsSidebar';
import { FolderExplorerTree } from '../../components/ordner/FolderExplorerTree';
import { routes } from '../../lib/routes';
import type { useFolderTreeActions } from './useFolderTreeActions';

interface LibraryTreePaneProps {
  folders: FolderDto[];
  selection: { folderId?: string; unassigned?: boolean };
  actions: ReturnType<typeof useFolderTreeActions>;
  onAddDocuments: (target: { folderId: string; label: string }) => void;
}

/** Library left pane: all documents, the folder tree (with management) and saved views. */
export function LibraryTreePane({
  folders,
  selection,
  actions,
  onAddDocuments,
}: LibraryTreePaneProps) {
  const { t } = useTranslation();
  const [treeQuery, setTreeQuery] = useState('');
  const allSelected = !selection.folderId && !selection.unassigned;

  return (
    <aside
      className="dateisystem-sidebar library-tree-pane"
      aria-label={t('filesystem.treePanelAria')}
      data-testid="library-tree-pane"
    >
      <NavLink
        to={routes.documents}
        end
        className={`library-tree-all${allSelected ? ' is-selected' : ''}`}
        aria-current={allSelected ? 'page' : undefined}
      >
        <Files size={16} strokeWidth={1.9} aria-hidden />
        {t('library.allDocuments')}
      </NavLink>
      <div className="dateisystem-sidebar-head">
        <h2 className="dateisystem-sidebar-title">{t('nav.folders')}</h2>
      </div>
      {actions.error ? (
        <p className="error library-tree-error" role="alert">
          {actions.error}
        </p>
      ) : null}
      <FolderExplorerTree
        folders={folders}
        selection={selection}
        treeQuery={treeQuery}
        onTreeQueryChange={setTreeQuery}
        onCreateRootFolder={actions.onCreateRootFolder}
        onCreateChildFolder={actions.onCreateChildFolder}
        onRenameFolder={actions.onRenameFolder}
        onDeleteFolder={actions.onDeleteFolder}
        onAddDocuments={onAddDocuments}
        onUploadFilesToFolder={actions.onUploadFilesToFolder}
      />
      <SavedViewsSidebar />
    </aside>
  );
}
