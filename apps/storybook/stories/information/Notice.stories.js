// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn } from '@docuvate/web-next/src/components/kit.js';
import { Note } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Notice',
};

export const Neutral = {
  parameters: { text: { de: ['Gut zu wissen'], en: ['Good to know'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Note}>${t('Der Entwurf gilt erst, wenn Sie ihn aktivieren.', 'The draft only counts once you activate it.')}</${Note}>`;
  },
};
export const WithAction = {
  parameters: { text: { de: ['Wartet auf Sie'], en: ['Waiting for you'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Note} tone="warn" icon="circle-help" acts=${html`<${Btn} kind="primary">${t('Prüfen', 'Review')}</${Btn}>`}>${t('Zwei Aufgaben warten auf Sie.', 'Two tasks are waiting for you.')}</${Note}>`;
  },
};
export const Failed = {
  parameters: {
    text: {
      de: ['Etwas ging schief', 'Wird beim Erscheinen vorgelesen.'],
      en: ['Something went wrong', 'Read out when it appears.'],
    },
  },
  render: (_, context) => {
    const t = words(context);
    return html`<${Note} tone="err" acts=${html`<${Btn}>${t('Noch einmal versuchen', 'Try again')}</${Btn}>`}>${t('Die Daten konnten nicht geladen werden.', 'The data could not be loaded.')}</${Note}>`;
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toBeVisible();
  },
};
