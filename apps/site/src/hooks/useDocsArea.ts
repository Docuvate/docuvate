// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useLocation } from 'react-router-dom';
import { getDocsExtended } from '../content/docsExtended';
import { useLocale } from '../context/LocaleContext';
import { docsAreaOf } from '../lib/docsGuides';
import { stripLocalePrefix } from '../lib/routes';

/** The docs area the current page belongs to, and the navigation of both areas. */
export function useDocsArea() {
  const { locale } = useLocale();
  const { pathname } = useLocation();
  const { areas } = getDocsExtended(locale);
  const area = docsAreaOf(stripLocalePrefix(pathname));
  return { area, areas, nav: areas[area] };
}
