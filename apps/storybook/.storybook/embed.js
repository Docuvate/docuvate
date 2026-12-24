// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';

import { embedded, globals } from './globals.js';

/** Colours of the website that the text around the examples takes over. */
const COLOURS = ['bg-raised', 'text', 'text-muted', 'border', 'accent'];

function takeColours() {
  const { body, documentElement } = window.parent.document;
  const site = getComputedStyle(documentElement);
  document.documentElement.style.setProperty('--page-bg', getComputedStyle(body).backgroundColor);
  for (const name of COLOURS)
    document.documentElement.style.setProperty(
      `--page-${name}`,
      site.getPropertyValue(`--dv-color-${name}`)
    );
}

/* The other side of this is apps/site/src/pages/DocsDesignPage.tsx. Both have the same origin. */
if (embedded) {
  document.documentElement.classList.add('embedded');
  takeColours();
  // Links leave the frame.
  document.head.append(Object.assign(document.createElement('base'), { target: '_top' }));

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    const theme = event.data?.siteTheme;
    if (typeof theme !== 'string') return;
    takeColours();
    // An update that changes nothing would still draw the examples again.
    if (theme !== globals().theme) addons.getChannel().emit(UPDATE_GLOBALS, { globals: { theme } });
  });

  // The website scrolls, not the frame.
  const page = document.getElementById('storybook-docs');
  new ResizeObserver(() => {
    const height = Math.ceil(page.getBoundingClientRect().height);
    if (page.querySelector('.doc'))
      window.parent.postMessage({ designHeight: height }, location.origin);
  }).observe(page);
}
