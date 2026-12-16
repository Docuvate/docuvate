// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useLocation } from 'react-router-dom';
import { getDocsExtended } from '../content/docsExtended';
import { useLocale } from '../context/LocaleContext';

type DocsPageHeaderProps = {
  title: string;
  lead: string;
};

/** Title, lead and the name of the sidebar group the page belongs to. */
export function DocsPageHeader({ title, lead }: DocsPageHeaderProps) {
  const { locale, localizePath } = useLocale();
  const { pathname } = useLocation();
  const here = pathname.replace(/\/$/, '');
  const group = getDocsExtended(locale).nav.find((g) =>
    g.items.some((i) => localizePath(i.path.split('#')[0] ?? '').replace(/\/$/, '') === here)
  );
  return (
    <header className="docs-page-header">
      {group ? <p className="docs-page-kicker">{group.title}</p> : null}
      <h1 className="docs-page-title">{title}</h1>
      <p className="docs-page-lead">{lead}</p>
    </header>
  );
}
