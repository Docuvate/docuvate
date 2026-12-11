// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** @vitest-environment jsdom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../../i18n';
import { DockedSidebar } from './AppSidebar';

const api = vi.hoisted(() => ({
  listFolders: vi.fn(),
  listSavedViews: vi.fn(),
}));
vi.mock('../../lib/api', () => api);

function renderAt(path: string) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <DockedSidebar collapsed={false} onToggleCollapsed={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
  api.listFolders.mockResolvedValue([
    { id: 'a', name: 'Steuern', parentId: null, createdAt: '', updatedAt: '' },
  ]);
  api.listSavedViews.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

describe('DockedSidebar folder tree', () => {
  it('shows the folder tree under Documents', async () => {
    renderAt('/documents');
    expect(await screen.findByRole('treeitem', { name: 'Steuern' })).toBeTruthy();
  });

  it('leaves the tree to the folder view, which shows it with management', async () => {
    renderAt('/filesystem/folders/a');
    await screen.findByRole('link', { name: 'Dokumente' });
    expect(screen.queryByRole('treeitem', { name: 'Steuern' })).toBeNull();
  });
});
