// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import '@fontsource-variable/inter/wght.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-400-italic.css';
import '@docuvate/tokens/css';
import '@docuvate/tokens/themes.css';
import '@docuvate/web-next/src/components/select.css';
import '@docuvate/web-next/src/styles.css';
import '@docuvate/web-next/src/components/controls.css';
import '@docuvate/web-next/src/ui.css';
import '@docuvate/web-next/src/components/codeBlock.css';
import './preview.css';
import './docs.css';
import './embed.js';
import './focus.js';

import { docuvateThemeAttribute, themeCatalog } from '@docuvate/tokens';
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { DocsFrame, Page, definedOf } from './page.js';

/** Example texts follow the chosen language until someone enters their own. */
const withSamples = (Story, { args, globals, parameters }) =>
  Story({ args: { ...parameters.samples?.[globals.locale], ...definedOf(args) } });

export default {
  tags: ['autodocs'],
  initialGlobals: { locale: 'de' },
  globalTypes: {
    locale: {
      description: 'Language of the documentation and the example texts',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'de', title: 'Deutsch' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    withSamples,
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
    docs: { container: DocsFrame, page: Page, codePanel: true },
  },
};
