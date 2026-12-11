// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** @vitest-environment jsdom */
import type { FolderDto } from '@docuvate/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../i18n';
import { FoldersSidebar } from './FoldersSidebar';

const listFolders = vi.hoisted(() => vi.fn());
vi.mock('../../lib/api', () => ({ listFolders }));

function folder(id: string, name: string, parentId: string | null = null): FolderDto {
  return { id, name, parentId, createdAt: '2026-01-01', updatedAt: '2026-01-01' };
}

function renderAt(path: string) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <FoldersSidebar />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

afterEach(() => {
  cleanup();
  listFolders.mockReset();
});

describe('FoldersSidebar', () => {
  it('shows root folders and expands subfolders on demand', async () => {
    listFolders.mockResolvedValue([
      folder('a', 'Steuern'),
      folder('b', '2025', 'a'),
      folder('c', 'Verträge'),
    ]);
    renderAt('/documents');
    expect(await screen.findByRole('treeitem', { name: 'Steuern' })).toBeTruthy();
    expect(screen.queryByRole('treeitem', { name: '2025' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Unterordner aufklappen' }));
    expect(screen.getByRole('treeitem', { name: '2025' })).toBeTruthy();
  });

  it('opens the path to the active folder and marks it as current', async () => {
    listFolders.mockResolvedValue([folder('a', 'Steuern'), folder('b', '2025', 'a')]);
    renderAt('/filesystem/folders/b');
    const active = await screen.findByRole('treeitem', { name: '2025' });
    expect(active.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('treeitem', { name: 'Steuern' }).getAttribute('aria-expanded')).toBe(
      'true'
    );
  });

  it('offers to create the first folder when there are none', async () => {
    listFolders.mockResolvedValue([]);
    renderAt('/documents');
    const link = await screen.findByRole('link', { name: 'Ordner anlegen' });
    expect(link.getAttribute('href')).toBe('/filesystem');
  });
});
