// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { FolderDto } from '@docuvate/contracts';
import { ChevronDown, ChevronRight, Folder, FolderOpen, FolderPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';

import { childFolders, folderHref } from '../../lib/ordnerTree';
import { routes } from '../../lib/routes';
import { useFoldersQuery } from '../../lib/useFoldersQuery';

/** Folder ids from the root down to the folder shown in the current route, if any. */
function activeFolderPath(folders: FolderDto[], pathname: string): string[] {
  const prefix = `${routes.filesystem}/folders/`;
  if (!pathname.startsWith(prefix)) return [];
  const activeId = pathname.slice(prefix.length).split('/')[0];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const path: string[] = [];
  let current = byId.get(activeId);
  while (current) {
    path.unshift(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

interface FolderBranchProps {
  folders: FolderDto[];
  parentId: string | null;
  depth: number;
  expanded: ReadonlySet<string>;
  activeId: string | undefined;
  onToggle: (id: string) => void;
}

function FolderBranch({
  folders,
  parentId,
  depth,
  expanded,
  activeId,
  onToggle,
}: FolderBranchProps) {
  const { t } = useTranslation();
  const children = childFolders(folders, parentId);
  if (children.length === 0) return null;
  return (
    <ul className="sidebar-folder-list" role={depth === 0 ? 'tree' : 'group'}>
      {children.map((folder) => {
        const hasChildren = childFolders(folders, folder.id).length > 0;
        const open = expanded.has(folder.id);
        const active = folder.id === activeId;
        const Icon = open && hasChildren ? FolderOpen : Folder;
        return (
          <li key={folder.id} role="none">
            <div
              className="sidebar-folder-row"
              style={{ paddingInlineStart: `${String(depth * 0.75)}rem` }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  className="sidebar-folder-chevron"
                  aria-label={
                    open ? t('filesystem.collapseChildren') : t('filesystem.expandChildren')
                  }
                  aria-expanded={open}
                  onClick={() => {
                    onToggle(folder.id);
                  }}
                >
                  {open ? (
                    <ChevronDown size={14} strokeWidth={1.75} aria-hidden />
                  ) : (
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden />
                  )}
                </button>
              ) : (
                <span
                  className="sidebar-folder-chevron sidebar-folder-chevron--spacer"
                  aria-hidden
                />
              )}
              <NavLink
                to={folderHref(folder.id)}
                className={`sidebar-link sidebar-folder-link${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
                role="treeitem"
                aria-expanded={hasChildren ? open : undefined}
              >
                <span className="sidebar-link-icon" aria-hidden>
                  <Icon size={16} strokeWidth={1.75} />
                </span>
                <span className="sidebar-link-label">{folder.name}</span>
              </NavLink>
            </div>
            {hasChildren && open ? (
              <FolderBranch
                folders={folders}
                parentId={folder.id}
                depth={depth + 1}
                expanded={expanded}
                activeId={activeId}
                onToggle={onToggle}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Folder tree under "Documents" in the sidebar: navigation only. Creating, renaming and deleting
 * stay in the folder view, which the header links to.
 */
export function FoldersSidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { folders, loading } = useFoldersQuery();
  const [manuallyToggled, setManuallyToggled] = useState<ReadonlyMap<string, boolean>>(
    () => new Map()
  );

  const path = useMemo(() => activeFolderPath(folders, pathname), [folders, pathname]);
  const activeId = path.at(-1);
  const expanded = useMemo(() => {
    const open = new Set<string>(path.slice(0, -1));
    for (const [id, isOpen] of manuallyToggled) {
      if (isOpen) open.add(id);
      else open.delete(id);
    }
    return open;
  }, [path, manuallyToggled]);

  const onToggle = (id: string) => {
    setManuallyToggled((previous) => {
      const next = new Map(previous);
      next.set(id, !expanded.has(id));
      return next;
    });
  };

  if (loading) return null;

  if (folders.length === 0) {
    return (
      <div className="sidebar-folders">
        <NavLink to={routes.filesystem} className="sidebar-link sidebar-folder-create">
          <span className="sidebar-link-icon" aria-hidden>
            <FolderPlus size={16} strokeWidth={1.75} />
          </span>
          <span className="sidebar-link-label">{t('nav.createFolder')}</span>
        </NavLink>
      </div>
    );
  }

  const unassignedActive = pathname === routes.filesystemUnassigned;
  return (
    <div className="sidebar-folders" aria-label={t('filesystem.treeNavAria')}>
      <NavLink to={routes.filesystem} className="sidebar-folders-heading" end>
        {t('nav.folders')}
      </NavLink>
      <FolderBranch
        folders={folders}
        parentId={null}
        depth={0}
        expanded={expanded}
        activeId={activeId}
        onToggle={onToggle}
      />
      <NavLink
        to={routes.filesystemUnassigned}
        className={`sidebar-link sidebar-folder-link${unassignedActive ? ' active' : ''}`}
        aria-current={unassignedActive ? 'page' : undefined}
      >
        <span className="sidebar-link-icon" aria-hidden>
          <Folder size={16} strokeWidth={1.75} />
        </span>
        <span className="sidebar-link-label">{t('nav.unassigned')}</span>
      </NavLink>
    </div>
  );
}
