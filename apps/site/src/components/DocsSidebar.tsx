// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link, useLocation } from 'react-router-dom';
import { useDocsArea } from '../hooks/useDocsArea';
import { useLocale } from '../context/LocaleContext';

function normalize(path: string): string {
  return path.replace(/\/$/, '') || '/';
}

/** The pages of the current docs area. The other area is one click away in the area switch. */
function DocsNavGroups() {
  const { localizePath } = useLocale();
  const { nav } = useDocsArea();
  const pathname = normalize(useLocation().pathname);

  return nav.groups.map((group) => (
    <div key={group.title} className="docs-sidebar-group">
      <p className="docs-sidebar-group-title">{group.title}</p>
      <div className="docs-sidebar-links">
        {group.items.map((item) => {
          const to = localizePath(item.path);
          return (
            <Link key={item.path} to={to} aria-current={pathname === to ? 'page' : undefined}>
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  ));
}

export function DocsSidebar() {
  const { nav } = useDocsArea();
  return (
    <nav className="docs-sidebar" aria-label={nav.label}>
      <DocsNavGroups />
    </nav>
  );
}

/** The same page list for small screens, where the sidebar is hidden. */
export function DocsMobileNav() {
  const { content } = useLocale();
  const { pathname } = useLocation();
  return (
    <details key={pathname} className="docs-mobile-nav">
      <summary>{content.docs.pagesLabel}</summary>
      <nav aria-label={content.docs.pagesLabel}>
        <DocsNavGroups />
      </nav>
    </details>
  );
}
