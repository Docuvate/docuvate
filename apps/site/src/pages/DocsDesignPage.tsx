// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ClientOnly } from '../components/ClientOnly';
import { DocsAreaSwitch } from '../components/DocsAreaSwitch';
import { DocsPageHeader } from '../components/DocsPageHeader';
import { DocsMobileNav, DocsSidebar } from '../components/DocsSidebar';
import { useLocale } from '../context/LocaleContext';
import { designPageAt, type DesignPage } from '../lib/designPages';
import { stripLocalePrefix } from '../lib/routes';
import { useDocuvateTheme } from '../lib/useDocuvateTheme';

const STORYBOOK = `${import.meta.env.BASE_URL}storybook/`;

/**
 * Text and examples of one page, drawn by the Storybook (apps/storybook) without its own frame. It
 * takes over the colours of this site and reports its height, so that only the site scrolls. Its
 * side of this is apps/storybook/.storybook/embed.js.
 */
function Examples({ page, locale }: { page: DesignPage; locale: 'de' | 'en' }) {
  const { theme } = useDocuvateTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  const [src] = useState(
    () =>
      `${STORYBOOK}iframe.html?${new URLSearchParams({
        id: `${page.id}--docs`,
        viewMode: 'docs',
        embed: '1',
        globals: `theme:${theme};locale:${locale}`,
      }).toString()}`
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent<{ designHeight?: unknown } | null>) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (typeof event.data?.designHeight === 'number') setHeight(event.data.designHeight);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // The first height means that the frame listens.
  const ready = height > 0;
  useEffect(() => {
    if (ready)
      frame.current?.contentWindow?.postMessage({ siteTheme: theme }, window.location.origin);
  }, [theme, ready]);

  return (
    <iframe
      ref={frame}
      className="docs-design-frame"
      data-ready={ready}
      src={src}
      title={page[locale].title}
      style={ready ? { height } : undefined}
    />
  );
}

export function DocsDesignPage() {
  const { content, locale } = useLocale();
  const { theme } = useDocuvateTheme();
  const page = designPageAt(stripLocalePrefix(useLocation().pathname));
  if (!page) return null;
  const { title, lead } = page[locale];
  const storybook = `${STORYBOOK}index.html?${new URLSearchParams({
    path: `/docs/${page.id}--docs`,
    globals: `theme:${theme};locale:${locale}`,
  }).toString()}`;
  return (
    <div className="site-container docs-layout docs-design">
      <DocsAreaSwitch />
      <DocsSidebar />
      <div className="docs-main">
        <DocsMobileNav />
        <article>
          <DocsPageHeader title={title} lead={lead} />
          <ClientOnly fallback={<div className="docs-design-frame" />}>
            <Examples key={`${page.id}.${locale}`} page={page} locale={locale} />
          </ClientOnly>
          <a className="docs-design-open" href={storybook} target="_blank" rel="noreferrer">
            {content.designPage.open}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </article>
      </div>
    </div>
  );
}
