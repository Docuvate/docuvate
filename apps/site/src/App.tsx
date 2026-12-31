// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { LocaleProvider } from './context/LocaleContext';
import { SiteShell } from './components/SiteShell';
import { SiteScrollManager } from './components/SiteScrollManager';
import { LandingPage } from './pages/LandingPage';
import { DocsPage } from './pages/DocsPage';
import { DocsApiPage } from './pages/DocsApiPage';
import { DocsDesignPage } from './pages/DocsDesignPage';
import { DocsSdksPage } from './pages/DocsSdksPage';
import { ImprintPage, LicensePage, PrivacyPage } from './pages/LegalPage';
import { DocsCompareHubPage } from './pages/DocsCompareHubPage';
import { DocsCompareMethodologyPage } from './pages/DocsCompareMethodologyPage';
import { DocsCompareDetailRoute } from './pages/docs/DocsCompareDetailRoute';
import { DocsGuidePage } from './pages/DocsGuidePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrismPage } from './pages/PrismPage';
import { DESIGN_PAGES } from './lib/designPages';
import { DOCS_GUIDES } from './lib/docsGuides';
import { track } from './lib/stats';
import { pageMetaForPath } from './lib/pageMeta';
import { localeFromPathname } from './lib/routes';
import {
  AutomationDetailPage,
  LabelSetDetailPage,
  MarketplacePage,
  SchemaDetailPage,
} from './pages/MarketplacePage';
import { LegalTextPage, PricesPage } from './pages/CloudOfferPages';
import { FeaturesPage } from './pages/FeaturesPage';
import { TrustPage } from './pages/TrustPage';

function SiteRoutes() {
  const location = useLocation();
  const locale = localeFromPathname(location.pathname);

  // The first page brings its title in the HTML; this covers moving on inside the site.
  useEffect(() => {
    document.title = pageMetaForPath(location.pathname).title;
    track('site_start');
    if (/^(\/en)?\/(funktionen|preise|docs)(\/|$)/.test(location.pathname)) track('product_view');
  }, [location.pathname]);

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
          <Route path="/docs/vergleiche" element={<DocsCompareHubPage />} />
          <Route path="/docs/vergleiche/methodik" element={<DocsCompareMethodologyPage />} />
          <Route path="/docs/vergleiche/:slug" element={<DocsCompareDetailRoute />} />
          <Route path="/docs/api" element={<DocsApiPage />} />
          {DESIGN_PAGES.map((p) => (
            <Route key={p.id} path={p.path} element={<DocsDesignPage />} />
          ))}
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
          <Route path="/prism" element={<PrismPage />} />
          <Route path="/funktionen" element={<FeaturesPage />} />
          <Route path="/vertrauen" element={<TrustPage />} />
          <Route path="/impressum" element={<ImprintPage />} />
          <Route path="/datenschutz" element={<PrivacyPage />} />
          <Route path="/lizenz" element={<LicensePage />} />
          <Route path="/preise" element={<PricesPage />} />
          <Route path="/agb" element={<LegalTextPage text="terms" />} />
          <Route path="/auftragsverarbeitung" element={<LegalTextPage text="dataProcessing" />} />

          <Route path="/en" element={<LandingPage />} />
          <Route path="/en/docs" element={<DocsPage />} />
          {DOCS_GUIDES.map((guide) => (
            <Route
              key={guide.key}
              path={`/en${guide.en}`}
              element={<DocsGuidePage guide={guide.key} />}
            />
          ))}
          <Route path="/en/docs/comparisons" element={<DocsCompareHubPage />} />
          <Route path="/en/docs/comparisons/methodology" element={<DocsCompareMethodologyPage />} />
          <Route path="/en/docs/comparisons/:slug" element={<DocsCompareDetailRoute />} />
          <Route path="/en/docs/api" element={<DocsApiPage />} />
          {DESIGN_PAGES.map((p) => (
            <Route key={p.id} path={`/en${p.path}`} element={<DocsDesignPage />} />
          ))}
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
          <Route path="/en/prism" element={<PrismPage />} />
          <Route path="/en/funktionen" element={<FeaturesPage />} />
          <Route path="/en/vertrauen" element={<TrustPage />} />
          <Route path="/en/impressum" element={<ImprintPage />} />
          <Route path="/en/datenschutz" element={<PrivacyPage />} />
          <Route path="/en/license" element={<LicensePage />} />
          <Route path="/en/preise" element={<PricesPage />} />
          <Route path="/en/agb" element={<LegalTextPage text="terms" />} />
          <Route
            path="/en/auftragsverarbeitung"
            element={<LegalTextPage text="dataProcessing" />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </SiteShell>
    </LocaleProvider>
  );
}

export function App() {
  return <SiteRoutes />;
}
