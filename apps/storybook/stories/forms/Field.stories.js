// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Field, InlineName } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect } from 'storybook/test';

const DOC = [
  'A name, an input, and below it a hint or an error.',
  '',
  '**When to use:** every input in a form or dialog. It connects the name with the input for screen readers.',
  '',
  '**Not for:** settings that take effect at once. Those are rows, see Layout/Page.',
  '',
  '- The placeholder never replaces the name.',
  '- An error says what to do next and takes the place of the hint.',
  '- Do not set height, border or arrow on a single field. All kinds share one rule.',
].join('\n');

export default {
  title: 'Forms/Field',
  parameters: { controls: { disable: false }, docs: { description: { component: DOC } } },
  render: (args) =>
    html`<${Field} ...${args}><input defaultValue="Rechnung Stadtwerke" /></${Field}>`,
  args: { label: 'Titel', hint: '', error: '' },
  argTypes: {
    label: { description: 'Names the field, above it' },
    hint: { description: 'Small text below the field' },
    error: { description: 'Replaces the hint and is announced to screen readers' },
  },
};

export const Text = {
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByLabelText('Titel');
    await userEvent.clear(input);
    await userEvent.type(input, 'Mietvertrag');
    await expect(input).toHaveValue('Mietvertrag');
  },
};
export const WithHint = { args: { hint: 'So finden Sie das Dokument wieder.' } };
export const WithError = {
  args: { error: 'Der Titel darf nicht leer sein.' },
  render: (args) => html`<${Field} ...${args}><input aria-invalid="true" /></${Field}>`,
};
/** Every kind of field has the same height, border, padding and focus ring. */
export const AllKinds = {
  render: () =>
    html`<div class="sb-stack" style=${{ maxWidth: '360px' }}>
      <${Field} label="Titel"><input placeholder="Rechnung" /></${Field}>
      <${Field} label="Datum"><input type="date" defaultValue="2026-03-14" /></${Field}>
      <${Field} label="Ordner"><select><option>Haus und Garten</option><option>Steuer</option></select></${Field}>
      <${Field} label="Suche"><input type="search" defaultValue="Strom" /></${Field}>
      <${Field} label="Notiz"><textarea rows="3" defaultValue="Zahlung per Lastschrift."></textarea></${Field}>
      <${Field} label="Kennung"><input disabled defaultValue="R-2026-104" /></${Field}>
    </div>`,
};
/** Naming something in place. A problem is explained right there and the entry stays. */
export const InlineNameError = {
  render: () =>
    html`<${InlineName}
      label="Name des Ordners"
      value="Steuer"
      save=${async () => 'Diesen Ordner gibt es schon.'}
      close=${() => {}}
    />`,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Speichern' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Diesen Ordner gibt es schon.'
    );
  },
};
