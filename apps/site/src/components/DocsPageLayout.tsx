// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { DocsAreaSwitch } from './DocsAreaSwitch';
import { DocsMobileNav, DocsSidebar } from './DocsSidebar';
import { DocsTocDesktop, DocsTocMobile } from './DocsToc';
import { useDocsTocItems } from '../hooks/useDocsTocItems';

type DocsPageLayoutProps = {
  children: ReactNode;
  /** For wide tables: the content also takes the column of the table of contents. */
  wide?: boolean;
};

export function DocsPageLayout({ children, wide = false }: DocsPageLayoutProps) {
  const articleRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const tocItems = useDocsTocItems(articleRef, location.pathname);

  return (
    <div className={`site-container docs-layout${wide ? ' docs-wide' : ''}`}>
      <DocsAreaSwitch />
      <DocsSidebar />
      <div className="docs-main">
        <DocsMobileNav />
        <DocsTocMobile items={tocItems} />
        <article ref={articleRef} className="docs-prose docs-article">
          {children}
        </article>
      </div>
      {!wide && <DocsTocDesktop items={tocItems} />}
    </div>
  );
}
