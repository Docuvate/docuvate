// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { themeCatalog } from '@docuvate/tokens';
import { addons } from 'storybook/manager-api';

import { frameTheme } from './frameTheme.js';

const show = (id) => {
  const theme = themeCatalog.find((t) => t.id === id);
  if (theme) addons.setConfig({ theme: frameTheme(theme) });
};

// The frame follows the theme of the stories, from the first paint on.
const fromAddress = /(?:^|;)theme:([\w-]+)/.exec(
  new URLSearchParams(location.search).get('globals') ?? ''
);
show(fromAddress?.[1] ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

addons.register('docuvate', (api) => {
  api.on('globalsUpdated', ({ globals }) => show(globals.theme));
  if (window.parent === window) return;

  // Inside docuvate.de/docs/design: say which page is open, and take over the theme of the site.
  // Its side of this is apps/site/src/pages/DocsDesignPage.tsx.
  const tell = () =>
    window.parent.postMessage({ storybookPath: api.getUrlState().path }, location.origin);
  api.on('storyRendered', tell);
  api.on('docsRendered', tell);
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    const theme = event.data?.siteTheme;
    if (themeCatalog.some((t) => t.id === theme)) api.updateGlobals({ theme });
  });
});
