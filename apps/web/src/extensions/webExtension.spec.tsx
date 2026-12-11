// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** @vitest-environment jsdom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { Sparkles } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import {
  DocumentDetailTabStrip,
  parseInspectorTabParam,
} from '../components/documents/DocumentDetailMetaBar';
import { DockedSidebar } from '../components/layout/AppSidebar';
import i18n from '../i18n';
import { getSettingsSectionNavItems } from '../lib/settingsSectionNav';
import { registerExtensionTranslations } from '.';

vi.mock('@docuvate/web-extension', () => ({
  default: {
    routes: [{ path: '/sample', element: <p>Sample extension page</p> }],
    navItems: [{ to: '/sample', labelKey: 'extSample.nav', icon: Sparkles }],
    settingsTabs: [{ to: '/settings/sample', labelKey: 'extSample.settingsTab' }],
    documentPanels: [
      {
        id: 'sample',
        labelKey: 'extSample.panel',
        render: ({ document }: { document: { title: string } }) => <p>{document.title}</p>,
      },
    ],
    translations: {
      de: {
        extSample: { nav: 'Beispiel', settingsTab: 'Beispiel-Einstellungen', panel: 'Beispiel' },
        nav: { home: 'Überschrieben' },
      },
      en: { extSample: { nav: 'Sample', settingsTab: 'Sample settings', panel: 'Sample' } },
    },
  },
}));

vi.mock('../lib/auth-client', () => ({
  authClient: {
    useSession: vi.fn(() => ({
      data: { session: { id: 'session-1' }, user: { id: 'user-1', name: 'U', email: 'u@x.de' } },
      isPending: false,
      error: null,
    })),
  },
  authSessionUserId: () => 'user-1',
}));

vi.mock('../components/AppShell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

beforeEach(async () => {
  registerExtensionTranslations(i18n);
  await i18n.changeLanguage('de');
});

afterEach(() => {
  cleanup();
});

describe('web extension slots', () => {
  it('adds its translations without overriding core keys', () => {
    expect(i18n.t('extSample.nav')).toBe('Beispiel');
    expect(i18n.t('nav.home')).not.toBe('Überschrieben');
  });

  it('renders extension routes inside the protected app shell', async () => {
    render(
      <MemoryRouter initialEntries={['/sample']}>
        <App />
      </MemoryRouter>
    );
    const page = await screen.findByText('Sample extension page');
    expect(page.closest('[data-testid="app-shell"]')).not.toBeNull();
  });

  it('adds nav entries to the sidebar and marks them active on their path', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/sample/detail']}>
          <DockedSidebar collapsed onToggleCollapsed={vi.fn()} />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const sample = screen
      .getAllByRole('link')
      .find((link) => link.getAttribute('href') === '/sample');
    expect(sample?.getAttribute('aria-current')).toBe('page');
    expect(sample?.textContent).toBe('Beispiel');
  });

  it('appends settings tabs after the core tabs', () => {
    expect(getSettingsSectionNavItems().at(-1)).toEqual({
      to: '/settings/sample',
      end: false,
      labelKey: 'extSample.settingsTab',
    });
  });

  it('offers document panels as inspector tabs, also as deep links', () => {
    expect(parseInspectorTabParam('ext:sample')).toBe('ext:sample');
    expect(parseInspectorTabParam('ext:unknown')).toBeUndefined();
    render(
      <DocumentDetailTabStrip
        panels={['details', 'labels', 'ext:sample']}
        activeTab="ext:sample"
        labelCount={0}
        onTabChange={vi.fn()}
      />
    );
    const tab = screen.getByRole('tab', { name: 'Beispiel' });
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(tab.getAttribute('aria-controls')).toBe('document-detail-panel-ext-sample');
  });
});
