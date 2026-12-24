// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ApiReferenceReact } from '@scalar/api-reference-react';
import '@scalar/api-reference-react/style.css';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { localizeApiHash } from '../lib/apiHashLocale';
import { scheduleApiPageScrollSync } from '../lib/apiPageScroll';
import '../styles/scalar-site-overrides.css';
import { useLocale } from '../context/LocaleContext';
import { observeScalarCopyButtons } from '../lib/scalarCopyButtons';
import { observeScalarDeChrome } from '../lib/scalarDeDomPatch';
import { observeScalarSidebarAccordion } from '../lib/scalarSidebarAccordion';
import { useDocuvateTheme } from '../lib/useDocuvateTheme';
import {
  marketingOpenApiServerDescription,
  marketingOpenApiServerUrl,
  scalarLocaleCustomCss,
  scalarReferenceOptions,
} from '../lib/scalarSiteLocale';

export function ApiReferencePanel() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { locale } = useLocale();
  const { theme } = useDocuvateTheme();
  const embedRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';
  const serverUrl = marketingOpenApiServerUrl(locale);
  const openApiSpecUrl =
    locale === 'en'
      ? `${import.meta.env.BASE_URL}openapi.en.json`
      : `${import.meta.env.BASE_URL}openapi.json`;
  const tagSlug = hash.match(/^#tag\/([^/]+)/i)?.[1] ?? '';

  useLayoutEffect(() => {
    const localized = localizeApiHash(hash, locale);
    if (localized !== hash) navigate({ hash: localized }, { replace: true });
  }, [hash, locale, navigate]);

  // Scalar starts from its own stored value or the system setting, not from the configuration.
  // Layout effects run before it mounts, so it starts in the theme chosen on the site.
  useLayoutEffect(() => {
    window.localStorage.setItem('colorMode', theme);
  }, [theme]);

  useEffect(() => {
    scheduleApiPageScrollSync();
    const onHash = () => scheduleApiPageScrollSync();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [hash, locale]);

  useEffect(() => {
    const root = embedRef.current;
    if (!root) {
      return undefined;
    }
    const stopAccordion = observeScalarSidebarAccordion(root);
    const stopCopy = observeScalarCopyButtons(root, locale);
    const stopChrome = locale === 'de' ? observeScalarDeChrome(root) : () => undefined;
    return () => {
      stopAccordion();
      stopCopy();
      stopChrome();
    };
  }, [locale]);

  return (
    <div
      ref={embedRef}
      className={`site-container scalar-embed scalar-embed-locale-${locale}${isDark ? ' scalar-embed-dark' : ' scalar-embed-light'}`}
    >
      <ApiReferenceReact
        key={`${locale}-${tagSlug}`}
        configuration={{
          spec: { url: openApiSpecUrl },
          theme: 'none',
          darkMode: isDark,
          baseServerURL: serverUrl,
          servers: [
            {
              url: serverUrl,
              description: marketingOpenApiServerDescription(locale),
            },
          ],
          layout: 'modern',
          hideDarkModeToggle: true,
          customCss: scalarLocaleCustomCss(locale),
          withDefaultFonts: false,
          ...scalarReferenceOptions(locale),
        }}
      />
    </div>
  );
}
