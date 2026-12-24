// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Tabs } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Layout/Tabs',
};

export const Parts = {
  parameters: { text: { de: ['Teile einer Seite'], en: ['Parts of a page'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Tabs}
      label=${t('Marktplatz', 'Marketplace')}
      value="labels"
      items=${[
        ['schemas', t('Schemas', 'Schemas'), '#schemas', 24],
        ['labels', t('Label-Sets', 'Label sets'), '#labels', 6],
        ['automations', t('Automationen', 'Automations'), '#automations', 9],
      ]}
    />`;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('link')[1]).toHaveAttribute('aria-current', 'page');
  },
};
