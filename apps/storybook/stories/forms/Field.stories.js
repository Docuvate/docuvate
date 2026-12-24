// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DateField } from '@docuvate/web-next/src/components/dateField.js';
import { Field, InlineName } from '@docuvate/web-next/src/components/kit.js';
import { Select } from '@docuvate/web-next/src/components/select.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/Field',
  parameters: {
    controls: { disable: false },
    samples: { de: { label: 'Titel' }, en: { label: 'Title' } },
  },
  render: (args, context) =>
    html`<${Field} ...${args}><input key=${context.globals.locale} defaultValue=${words(context)('Rechnung Stadtwerke', 'City utilities invoice')} /></${Field}>`,
  args: { label: undefined, hint: undefined, error: undefined },
  argTypes: {
    label: { control: 'text', text: { de: 'Name über dem Feld', en: 'Name above the field' } },
    hint: { control: 'text', text: { de: 'Kleiner Text darunter', en: 'Small text below it' } },
    error: {
      control: 'text',
      text: {
        de: 'Ersetzt den Hinweis und wird vorgelesen',
        en: 'Replaces the hint and is read aloud',
      },
    },
  },
};

export const Text = {
  parameters: { text: { de: ['Text'], en: ['Text'] } },
  play: async ({ canvas, userEvent, globals }) => {
    const input = canvas.getByLabelText(words({ globals })('Titel', 'Title'));
    await userEvent.clear(input);
    await userEvent.type(input, 'Mietvertrag');
    await expect(input).toHaveValue('Mietvertrag');
  },
};
export const WithHint = {
  parameters: {
    text: { de: ['Mit Hinweis'], en: ['With a hint'] },
    samples: {
      de: { label: 'Titel', hint: 'So finden Sie das Dokument wieder.' },
      en: { label: 'Title', hint: 'This is how you find the document again.' },
    },
  },
};
export const WithError = {
  parameters: {
    text: { de: ['Mit Fehler'], en: ['With an error'] },
    samples: {
      de: { label: 'Titel', error: 'Der Titel darf nicht leer sein.' },
      en: { label: 'Title', error: 'The title must not be empty.' },
    },
  },
  render: (args) => html`<${Field} ...${args}><input aria-invalid="true" /></${Field}>`,
};
export const AllKinds = {
  parameters: {
    text: {
      de: ['Alle Arten', 'Höhe, Rahmen, Abstand und Fokusring sind überall gleich.'],
      en: ['All kinds', 'Height, border, padding and focus ring are the same everywhere.'],
    },
  },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-stack" style=${{ maxWidth: '360px' }}>
      <${Field} label=${t('Titel', 'Title')}><input placeholder=${t('Rechnung', 'Invoice')} /></${Field}>
      <${Field} label=${t('Datum', 'Date')}><${DateField} label=${t('Datum', 'Date')} value="2026-03-14" /></${Field}>
      <${Field} label=${t('Ordner', 'Folder')}><${Select} options=${[
        ['home', t('Haus und Garten', 'House and garden')],
        ['tax', t('Steuer', 'Tax')],
      ]} value="home" /></${Field}>
      <${Field} label=${t('Suche', 'Search')}><input type="search" defaultValue=${t('Strom', 'Electricity')} /></${Field}>
      <${Field} label=${t('Notiz', 'Note')}><textarea rows="3" defaultValue=${t('Zahlung per Lastschrift.', 'Paid by direct debit.')}></textarea></${Field}>
      <${Field} label=${t('Kennung', 'Reference')}><input disabled defaultValue="R-2026-104" /></${Field}>
    </div>`;
  },
};
export const InlineNameError = {
  parameters: {
    text: {
      de: [
        'Direkt umbenennen',
        'Ein Problem steht gleich daneben, und die Eingabe bleibt erhalten.',
      ],
      en: ['Renaming in place', 'A problem is explained right there, and the entry stays.'],
    },
  },
  render: (_, context) => {
    const t = words(context);
    return html`<${InlineName}
      label=${t('Name des Ordners', 'Name of the folder')}
      value=${t('Steuer', 'Tax')}
      save=${async () => t('Diesen Ordner gibt es schon.', 'This folder already exists.')}
      close=${() => {}}
    />`;
  },
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Speichern' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      words({ globals })('Diesen Ordner gibt es schon.', 'This folder already exists.')
    );
  },
};
