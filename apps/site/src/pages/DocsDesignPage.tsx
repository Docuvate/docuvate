// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useRef, useState } from 'react';
import { ClientOnly } from '../components/ClientOnly';
import { DocsAreaSwitch } from '../components/DocsAreaSwitch';
import { useLocale } from '../context/LocaleContext';
import { useDocuvateTheme } from '../lib/useDocuvateTheme';

const STORYBOOK = `${import.meta.env.BASE_URL}storybook/index.html`;

/**
 * The Storybook, built from apps/storybook. It reports the page it shows, so that the address can be
 * shared and reloaded (its side of this: apps/storybook/.storybook/manager.js).
 */
function StorybookFrame({ title }: { title: string }) {
  const { theme } = useDocuvateTheme();
  const frame = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => {
    const query = new URLSearchParams({ globals: `theme:${theme}` });
    const path = new URLSearchParams(window.location.search).get('path');
    if (path) query.set('path', path);
    return `${STORYBOOK}?${query.toString()}`;
  });

  useEffect(() => {
    const onMessage = (event: MessageEvent<{ storybookPath?: unknown } | null>) => {
      if (event.source !== frame.current?.contentWindow) return;
      const path = event.data?.storybookPath;
      if (typeof path !== 'string') return;
      const url = new URL(window.location.href);
      url.searchParams.set('path', path);
      window.history.replaceState(window.history.state, '', url);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ siteTheme: theme }, window.location.origin);
  }, [theme]);

  return <iframe ref={frame} className="docs-design-frame" src={src} title={title} />;
}

export function DocsDesignPage() {
  const { content } = useLocale();
  const { title, lead, open } = content.designPage;
  return (
    <div className="docs-design">
      <div className="site-container docs-api-intro">
        <DocsAreaSwitch />
        <header className="docs-page-header">
          <h1 className="docs-page-title">{title}</h1>
          <p className="docs-page-lead">
            {lead}{' '}
            <a href={STORYBOOK} target="_blank" rel="noreferrer">
              {open}
            </a>
          </p>
        </header>
      </div>
      <ClientOnly fallback={<div className="docs-design-frame" />}>
        <StorybookFrame title={title} />
      </ClientOnly>
    </div>
  );
}
