// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import '@fontsource-variable/inter/wght.css';
import '@docuvate/tokens/css';
import '@docuvate/tokens/themes.css';
import '@docuvate/web-next/src/styles.css';
import '@docuvate/web-next/src/ui.css';
import './preview.css';

import { docuvateThemeAttribute, themeCatalog } from '@docuvate/tokens';
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { frameTheme } from './frameTheme.js';

/** Documentation pages follow the chosen theme too. Pages without stories have no theme of their own. */
function ThemedDocs({ context, children }) {
  const story = context.componentStories()[0];
  const id = story ? context.getStoryContext(story).globals.theme : null;
  const theme = themeCatalog.find((t) => t.id === id) ?? themeCatalog[0];
  return html`<${DocsContainer} context=${context} theme=${frameTheme(theme)}>${children}</${DocsContainer}>`;
}

export default {
  tags: ['autodocs'],
  decorators: [
    // `.ui` is where the app's rules for plain fields, headings and lists apply.
    (Story) => html`<div class="ui"><${Story} /></div>`,
    withThemeByDataAttribute({
      themes: Object.fromEntries(themeCatalog.map((t) => [t.id, t.id])),
      defaultTheme: 'light',
      attributeName: docuvateThemeAttribute,
    }),
  ],
  parameters: {
    layout: 'padded',
    // Turned on by the stories whose component can be tried with other values.
    controls: { disable: true, expanded: true },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
    docs: { container: ThemedDocs, codePanel: true },
  },
};
