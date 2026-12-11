// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { FolderDto } from '@docuvate/contracts';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { listFolders } from './api';
import { FOLDERS_CHANGED } from './foldersEvents';

const FOLDERS_QUERY_KEY = ['folders'] as const;

/** All folders of the workspace for navigation; reloads whenever the folder structure changes. */
export function useFoldersQuery(): { folders: FolderDto[]; loading: boolean } {
  const { data, isPending, refetch } = useQuery({
    queryKey: FOLDERS_QUERY_KEY,
    queryFn: listFolders,
    staleTime: 30_000,
  });
  useEffect(() => {
    const onChanged = () => {
      void refetch();
    };
    window.addEventListener(FOLDERS_CHANGED, onChanged);
    return () => {
      window.removeEventListener(FOLDERS_CHANGED, onChanged);
    };
  }, [refetch]);
  return { folders: data ?? [], loading: isPending };
}
