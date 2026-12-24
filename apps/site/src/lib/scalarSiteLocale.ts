// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SiteLocale } from './routes';

/** Scalar reference config subset used by the marketing embed. */
export type ScalarReferenceConfiguration = {
  hideClientButton: true;
  hiddenClients: true;
  hideModels: true;
  hideTestRequestButton: true;
  hideDownloadButton: true;
};

export const MARKETING_OPENAPI_SERVER_URL_DE = 'https://ihre-instanz.example/api/v1';
export const MARKETING_OPENAPI_SERVER_URL_EN = 'https://your-instance.example/api/v1';

export function marketingOpenApiServerUrl(locale: SiteLocale): string {
  return locale === 'de' ? MARKETING_OPENAPI_SERVER_URL_DE : MARKETING_OPENAPI_SERVER_URL_EN;
}

export function marketingOpenApiServerDescription(locale: SiteLocale): string {
  return locale === 'de'
    ? 'Beispiel-URL Ihrer selbst gehosteten API (in Docker Compose durch Ihre Domain ersetzen).'
    : 'Example URL for your self-hosted API (replace with your domain in Docker Compose).';
}

/** Scalar has no full i18n; hide English-only chrome and patch labels via CSS where needed. */
export function scalarReferenceOptions(_locale: SiteLocale): ScalarReferenceConfiguration {
  return {
    hideClientButton: true,
    hiddenClients: true,
    hideModels: true,
    hideTestRequestButton: true,
    hideDownloadButton: true,
  };
}

export function scalarLocaleCustomCss(locale: SiteLocale): string {
  if (locale === 'en') {
    return `
    .references-mobile-breadcrumbs::before {
      content: 'All endpoints';
    }
  `;
  }
  return `
    .references-mobile-breadcrumbs::before {
      content: 'Alle Endpunkte';
    }
    .ref-search-meta span span {
      font-size: 0;
    }
    .ref-search-meta span span::after {
      content: '↑↓ Auswählen';
      font-size: var(--dv-font-size-compact);
    }
    .ref-search-meta span span:last-child::after {
      content: '⏎ Öffnen';
    }
    .scalar-embed-locale-de .sidebar-search-placeholder {
      font-size: 0;
      line-height: 0;
    }
    .scalar-embed-locale-de .sidebar-search-placeholder::after {
      content: 'Suchen';
      font-size: var(--scalar-font-size-2, 0.875rem);
      line-height: 1.25rem;
    }
    .scalar-embed-locale-de .scalar-card.scalar-card-sticky > .scalar-card-content.scalar-card-header {
      font-size: 0 !important;
      line-height: 0 !important;
      color: transparent !important;
      min-height: 0 !important;
      background: transparent !important;
      border: none !important;
    }
    .scalar-embed-locale-de .scalar-card.scalar-card-sticky > .scalar-card-content.scalar-card-header::after {
      content: 'Operationen';
      display: block;
      font-size: var(--scalar-font-size-2, 0.875rem);
      font-weight: var(--scalar-font-medium, 600);
      line-height: 1.25rem;
      color: var(--scalar-color-1, inherit);
    }
    .scalar-embed-locale-de button.show-more,
    .scalar-embed-locale-de .show-more {
      font-size: 0 !important;
      line-height: 0 !important;
      color: transparent !important;
    }
    .scalar-embed-locale-de button.show-more::after,
    .scalar-embed-locale-de .show-more::after {
      content: 'Mehr anzeigen';
      font-size: var(--scalar-small, 0.8125rem);
      line-height: 1.25rem;
      font-weight: var(--scalar-semibold, 600);
      color: var(--scalar-color-1, inherit);
    }
    .scalar-embed-locale-de button.show-more svg,
    .scalar-embed-locale-de .show-more svg {
      display: none;
    }
    .scalar-embed-locale-de .request-body-title,
    .scalar-embed-locale-de [class*='request-body'] h3,
    .scalar-embed-locale-de .section-header:has(+ .request-body) {
      font-size: inherit;
    }
    .scalar-embed-locale-de .empty-state,
    .scalar-embed-locale-de .no-body {
      font-size: 0 !important;
      line-height: 0 !important;
      color: transparent !important;
    }
    .scalar-embed-locale-de .empty-state::after,
    .scalar-embed-locale-de .no-body::after {
      content: 'Kein Inhalt';
      font-size: var(--scalar-font-size-2, 0.875rem);
      line-height: 1.25rem;
      color: var(--scalar-color-2, inherit);
    }
  `;
}
