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
  listSavedViews: vi.fn(),
  listDocumentsPage: vi.fn(),
  listDuplicateSetsPage: vi.fn(),
  listDocumentReviewQueuePage: vi.fn(),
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
  api.listSavedViews.mockResolvedValue([]);
  api.listDocumentsPage.mockResolvedValue({ items: [], nextCursor: null });
  api.listDuplicateSetsPage.mockResolvedValue({ items: [], nextCursor: null });
  api.listDocumentReviewQueuePage.mockResolvedValue({ items: [], nextCursor: null });
});

afterEach(() => {
  cleanup();
});

describe('DockedSidebar open work', () => {
  it('shows the number of open decisions next to the inbox', async () => {
    api.listDocumentsPage.mockImplementation((query: { status?: string }) =>
      Promise.resolve({
        items:
          query.status === 'failed'
            ? [{ id: 'x', title: 'Kaputt', filename: 'x.pdf', status: 'failed' }]
            : [],
        nextCursor: null,
      })
    );
    renderAt('/documents');
    expect(await screen.findByLabelText('1 offen')).toBeTruthy();
  });

  it('marks only Duplikate as current on the duplicates page', async () => {
    renderAt('/documents/duplicates');
    const current = await screen.findAllByRole('link', { current: 'page' });
    expect(current.map((link) => link.textContent)).toEqual(['Duplikate']);
    const active = document.querySelectorAll('.sidebar-link.active');
    expect(active).toHaveLength(1);
  });
});
