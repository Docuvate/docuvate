// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ApiReferencePanel } from '../components/ApiReferencePanel';
import { DocsAreaSwitch } from '../components/DocsAreaSwitch';
import { ClientOnly } from '../components/ClientOnly';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';
import { marketingOpenApiServerUrl } from '../lib/scalarSiteLocale';

export function DocsApiPage() {
  const { content, locale } = useLocale();
  const { apiPage } = content;
  return (
    <div className="docs-api-full">
      <div className="site-container docs-api-intro">
        <DocsAreaSwitch />
        <header className="docs-page-header">
          <h1 className="docs-page-title">{content.nav.api}</h1>
          <p className="docs-page-lead">
            <RichText text={apiPage.lead} />
          </p>
        </header>
        <dl className="api-facts">
          <div>
            <dt>{apiPage.addressLabel}</dt>
            <dd>
              <code>{marketingOpenApiServerUrl(locale)}</code>
              <p>{apiPage.addressNote}</p>
            </dd>
          </div>
          <div>
            <dt>{apiPage.authLabel}</dt>
            <dd>
              <code>Authorization: Bearer dvt_…</code>
              <p>
                <RichText text={apiPage.authNote} />
              </p>
            </dd>
          </div>
          <div>
            <dt>{apiPage.contractLabel}</dt>
            <dd>
              <a
                className="api-facts-download"
                href={locale === 'de' ? '/openapi.json' : '/openapi.en.json'}
                download
              >
                {apiPage.contractDownload}
              </a>
              <p>{apiPage.contractNote}</p>
            </dd>
          </div>
        </dl>
      </div>
      <ClientOnly fallback={<div className="scalar-embed-loading">…</div>}>
        <ApiReferencePanel />
      </ClientOnly>
    </div>
  );
}
