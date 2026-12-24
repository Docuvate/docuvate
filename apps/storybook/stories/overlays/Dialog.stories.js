// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Ask, Btn, Dialog, Field } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

const run = fn();

/** A trigger and what it opens, so closing and the way back to the trigger can be tried. */
function Demo({ children, start = true }) {
  const [open, set] = useState(start);
  return html`<div><${Btn} onClick=${() => set(true)}>Öffnen</${Btn}>${open ? children(() => set(false)) : null}</div>`;
}

const DOC = [
  'A short task in front of the page.',
  '',
  '**When to use:** creating or naming something, or the one question before anything is deleted (`Ask`).',
  '',
  '**Not for:** messages that need no answer (use a toast) or long forms (use a page).',
  '',
  '- The focus stays inside and returns to the trigger. Escape and a click outside close it.',
  '- The main button repeats the action and stands on the right.',
  '- `drawer` is for details of something that stays visible next to it.',
].join('\n');

export default {
  title: 'Overlays/Dialog',
  parameters: {
    docs: {
      story: { inline: false, height: '420px' },
      description: {
        component: DOC,
      },
    },
  },
};

const form = (drawer) => (close) =>
  html`<${Dialog} title="Neuer Ordner" drawer=${drawer} onClose=${close} foot=${html`<${Btn} onClick=${close}>Abbrechen</${Btn}><${Btn} kind="primary" onClick=${close}>Anlegen</${Btn}>`}><${Field} label="Name"><input /></${Field}></${Dialog}>`;

export const Form = {
  render: () => html`<${Demo}>${form(false)}</${Demo}>`,
  play: async () => {
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus());
  },
};
export const Drawer = { render: () => html`<${Demo}>${form(true)}</${Demo}>` };
export const EscapeCloses = {
  render: () => html`<${Demo} start=${false}>${form(false)}</${Demo}>`,
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Öffnen' });
    await userEvent.click(trigger);
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};
/** The one question before anything is deleted. The button repeats what will happen. */
export const ConfirmDelete = {
  render: () =>
    html`<${Demo}>${(close) => html`<${Ask} onClose=${close} o=${{ title: 'Ordner löschen', cta: 'Ordner löschen', text: 'Die Dokumente darin bleiben erhalten.', run }} />`}</${Demo}>`,
  play: async () => {
    await expect(await screen.findByRole('dialog', { name: 'Ordner löschen' })).toBeVisible();
    await expect(run).not.toHaveBeenCalled();
  },
};
