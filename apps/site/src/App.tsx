// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Route, Routes, useLocation } from 'react-router-dom';
import { LocaleProvider } from './context/LocaleContext';
import { SiteShell } from './components/SiteShell';
import { SiteScrollManager } from './components/SiteScrollManager';
import { LandingPage } from './pages/LandingPage';
import { DocsPage } from './pages/DocsPage';
import { DocsApiPage } from './pages/DocsApiPage';
import { DocsSdksPage } from './pages/DocsSdksPage';
import { ImprintPage, LicensePage, PrivacyPage } from './pages/LegalPage';
import { DocsCompareIndexRedirect } from './pages/DocsCompareIndexRedirect';
import { DocsCompareMethodologyPage } from './pages/DocsCompareMethodologyPage';
import { DocsCompareDetailRoute } from './pages/docs/DocsCompareDetailRoute';
import { DocsGuidePage } from './pages/DocsGuidePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { NoticeToolPage } from './pages/NoticeToolPage';
import { NOTICE_TOOL_PATHS, PREVIEW_TOOLS } from './lib/previewTools';
import { DOCS_GUIDES } from './lib/docsGuides';
import { localeFromPathname } from './lib/routes';
import {
  AutomationDetailPage,
  LabelSetDetailPage,
  MarketplacePage,
  SchemaDetailPage,
} from './pages/MarketplacePage';
import { TrustPage } from './pages/TrustPage';

function SiteRoutes() {
  const location = useLocation();
  const locale = localeFromPathname(location.pathname);

  return (
    <LocaleProvider locale={locale}>
      <SiteScrollManager />
      <SiteShell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/docs" element={<DocsPage />} />
          {DOCS_GUIDES.map((guide) => (
            <Route key={guide.key} path={guide.de} element={<DocsGuidePage guide={guide.key} />} />
          ))}
          <Route path="/docs/vergleiche" element={<DocsCompareIndexRedirect />} />
          <Route path="/docs/vergleiche/methodik" element={<DocsCompareMethodologyPage />} />
          <Route path="/docs/vergleiche/:slug" element={<DocsCompareDetailRoute />} />
          <Route path="/docs/api" element={<DocsApiPage />} />
          <Route path="/docs/sdks" element={<DocsSdksPage />} />
          <Route path="/marktplatz" element={<MarketplacePage key="schemas" tab="schemas" />} />
          <Route
            path="/marktplatz/labels"
            element={<MarketplacePage key="labels" tab="labels" />}
          />
          <Route
            path="/marktplatz/automationen"
            element={<MarketplacePage key="automations" tab="automations" />}
          />
          <Route path="/automationen/:id" element={<AutomationDetailPage />} />
          <Route path="/schemas" element={<MarketplacePage key="schemas" tab="schemas" />} />
          <Route path="/labels/:id" element={<LabelSetDetailPage />} />
          <Route path="/schemas/:id" element={<SchemaDetailPage />} />
          <Route path="/vertrauen" element={<TrustPage />} />
          <Route path="/impressum" element={<ImprintPage />} />
          <Route path="/datenschutz" element={<PrivacyPage />} />
          <Route path="/lizenz" element={<LicensePage />} />

          <Route path="/en" element={<LandingPage />} />
          <Route path="/en/docs" element={<DocsPage />} />
          {DOCS_GUIDES.map((guide) => (
            <Route
              key={guide.key}
              path={`/en${guide.en}`}
              element={<DocsGuidePage guide={guide.key} />}
            />
          ))}
          <Route path="/en/docs/comparisons" element={<DocsCompareIndexRedirect />} />
          <Route path="/en/docs/comparisons/methodology" element={<DocsCompareMethodologyPage />} />
          <Route path="/en/docs/comparisons/:slug" element={<DocsCompareDetailRoute />} />
          <Route path="/en/docs/api" element={<DocsApiPage />} />
          <Route path="/en/docs/sdks" element={<DocsSdksPage />} />
          <Route path="/en/marktplatz" element={<MarketplacePage key="schemas" tab="schemas" />} />
          <Route
            path="/en/marktplatz/labels"
            element={<MarketplacePage key="labels" tab="labels" />}
          />
          <Route
            path="/en/marktplatz/automationen"
            element={<MarketplacePage key="automations" tab="automations" />}
          />
          <Route path="/en/automationen/:id" element={<AutomationDetailPage />} />
          <Route path="/en/schemas" element={<MarketplacePage key="schemas" tab="schemas" />} />
          <Route path="/en/labels/:id" element={<LabelSetDetailPage />} />
          <Route path="/en/schemas/:id" element={<SchemaDetailPage />} />
          <Route path="/en/vertrauen" element={<TrustPage />} />
          <Route path="/en/impressum" element={<ImprintPage />} />
          <Route path="/en/datenschutz" element={<PrivacyPage />} />
          <Route path="/en/license" element={<LicensePage />} />
          {PREVIEW_TOOLS
            ? Object.values(NOTICE_TOOL_PATHS).map((path) => (
                <Route key={path} path={path} element={<NoticeToolPage />} />
              ))
            : null}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </SiteShell>
    </LocaleProvider>
  );
}

export function App() {
  return <SiteRoutes />;
}
