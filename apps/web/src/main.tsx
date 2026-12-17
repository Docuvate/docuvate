// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import '@fontsource-variable/inter/wght.css';
import './styles/global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { App } from './App';
import { RouteErrorFallback } from './components/RouteErrorFallback';
import { registerExtensionTranslations } from './extensions';
import i18n from './i18n';
import { initDocuvateTheme } from './lib/docuvateTheme';
import { createAppQueryClient } from './lib/queryClient';

initDocuvateTheme();
registerExtensionTranslations(i18n);
import './components/ui/components.css';
import './components/ui/ds.css';
import './components/errors/error-scenes.css';
import './styles/app.css';
import './components/pipeline/pipeline.css';
import './pages/schemas/schemas.css';
import './pages/data/data-views.css';

declare global {
  interface Window {
    __DOCUVATE_BUILD_SHA__?: string;
  }
}

const viteBuildSha = import.meta.env.VITE_DOCUVATE_BUILD_SHA?.trim();
window.__DOCUVATE_BUILD_SHA__ = viteBuildSha ?? __DOCUVATE_BUILD_SHA__;

const queryClient = createAppQueryClient();

/**
 * The classic app is served under /classic/ and, for the few screens the new app still links to,
 * at their old paths (/settings/connectors/…). Routes resolve below whichever prefix served the page.
 */
const CLASSIC_PREFIX = '/classic';
const basename =
  window.location.pathname === CLASSIC_PREFIX ||
  window.location.pathname.startsWith(`${CLASSIC_PREFIX}/`)
    ? CLASSIC_PREFIX
    : undefined;

const router = createBrowserRouter(
  [
    {
      path: '/*',
      element: <App />,
      errorElement: <RouteErrorFallback />,
    },
  ],
  { basename }
);

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);
