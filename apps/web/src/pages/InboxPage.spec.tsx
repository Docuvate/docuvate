// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** @vitest-environment jsdom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import i18n from '../i18n';
import { InboxPage } from './InboxPage';

const api = vi.hoisted(() => ({
  listDocumentsPage: vi.fn(),
  listDocumentReviewQueuePage: vi.fn(),
  listDuplicateSetsPage: vi.fn(),
  requeueDocumentExtraction: vi.fn(),
}));
vi.mock('../lib/api', () => api);

function reviewItem(id: string, title: string, fields: number, duplicate = false) {
  return {
    documentId: id,
    title,
    filename: `${id}.pdf`,
    documentDate: null,
    suggestedDocumentDate: null,
    uploadDate: '2026-12-11',
    labelSuggestions: [],
    fieldSuggestions: Array.from({ length: fields }, (_, i) => ({ key: `f${String(i)}` })),
    duplicateStack: duplicate ? { stackId: 's1', versionCount: 2, pendingReview: true } : null,
  };
}

function renderPage() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <InboxPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
  api.listDocumentsPage.mockImplementation((query: { status?: string }) =>
    Promise.resolve({
      items:
        query.status === 'failed'
          ? [{ id: 'bad', title: '', filename: 'kaputt.pdf', status: 'failed' }]
          : [],
      nextCursor: null,
    })
  );
  api.listDocumentReviewQueuePage.mockResolvedValue({
    items: [reviewItem('a', 'Rechnung A', 2), reviewItem('b', 'Vertrag B', 1)],
    nextCursor: null,
  });
  api.listDuplicateSetsPage.mockResolvedValue({
    items: [
      {
        setId: 's1',
        documents: [
          { documentId: 'b', title: 'Vertrag B', filename: 'b.pdf', createdAt: '' },
          { documentId: 'c', title: 'Vertrag B Kopie', filename: 'c.pdf', createdAt: '' },
        ],
        maxSimilarity: 0.97,
        similarityPercent: 97,
        bulkArchiveEligible: false,
        sources: [],
      },
    ],
    nextCursor: null,
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('InboxPage', () => {
  it('lists failed recognition first, then duplicates, then values to review', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Eingang' });
    await within(list).findByText('Rechnung A');
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((row) => row.getAttribute('data-kind'))).toEqual([
      'failed',
      'duplicate',
      'values',
      'values',
    ]);
    expect(within(rows[0]).getByText('kaputt.pdf')).toBeTruthy();
    expect(within(rows[0]).getByRole('button', { name: 'Erneut erkennen' })).toBeTruthy();
    expect(within(rows[2]).getByText('2 Werte prüfen')).toBeTruthy();
    expect(within(rows[2]).getByRole('link', { name: 'Prüfen' }).getAttribute('href')).toBe(
      '/documents/a?review=1'
    );
  });

  it('filters by kind', async () => {
    renderPage();
    const list = await screen.findByRole('list', { name: 'Eingang' });
    await within(list).findByText('Rechnung A');
    fireEvent.click(screen.getByRole('button', { name: /^Fehler/ }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
  });

  it('says when nothing is open', async () => {
    api.listDocumentsPage.mockResolvedValue({ items: [], nextCursor: null });
    api.listDocumentReviewQueuePage.mockResolvedValue({ items: [], nextCursor: null });
    api.listDuplicateSetsPage.mockResolvedValue({ items: [], nextCursor: null });
    renderPage();
    expect(await screen.findByText('Alles erledigt')).toBeTruthy();
  });
});
