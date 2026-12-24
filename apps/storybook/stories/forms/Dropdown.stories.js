// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Field } from '@docuvate/web-next/src/components/kit.js';
import { Select } from '@docuvate/web-next/src/components/select.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

const schemas = (t) => [
  ['plan', t('Businessplan', 'Business plan')],
  ['invoice', t('Rechnung', 'Invoice')],
  ['contract', t('Vertrag', 'Contract')],
];
const folders = (t) => [
  ['', t('Alle Dokumente', 'All documents')],
  {
    group: t('Nur Ordner', 'Folders only'),
    options: [
      ['home', t('Haus und Garten', 'House and garden')],
      ['tax', t('Steuer', 'Tax')],
    ],
  },
  { group: t('Nur Label', 'Labels only'), options: [['open', t('Offen', 'Open')]] },
];
const years = Array.from({ length: 40 }, (_, i) => [2000 + i, String(2000 + i)]);

/** Keeps the chosen value, as a page would. */
function Kept({ label, value: first, set, ...p }) {
  const [value, setValue] = useState(first);
  return html`<div style=${{ maxWidth: '360px' }}><${Field} label=${label}><${Select} ...${p} value=${value} set=${(
    v
  ) => {
    setValue(v);
    set?.(v);
  }} /></${Field}></div>`;
}
const field = (canvas, globals, de = 'Schema', en = 'Schema') =>
  canvas.getByRole('combobox', { name: words({ globals })(de, en) });
const option = (name) => screen.getByRole('option', { name });

export default {
  title: 'Forms/Dropdown',
  parameters: { controls: { disable: false } },
  render: (args, context) =>
    html`<${Kept}
      key=${context.globals.locale}
      label="Schema"
      options=${schemas(words(context))}
      ...${args}
    />`,
  args: { value: 'plan', placeholder: undefined, disabled: false, set: fn() },
  argTypes: {
    value: { control: false, text: { de: 'Der gewählte Wert', en: 'The chosen value' } },
    options: {
      control: false,
      text: {
        de: 'Paare aus Wert und Name, dazu Gruppen mit eigenen Einträgen',
        en: 'Pairs of value and name, and groups with their own entries',
      },
    },
    placeholder: {
      control: 'text',
      text: {
        de: 'Steht im Feld, solange nichts gewählt ist',
        en: 'Stands in the field while nothing is chosen',
      },
    },
    disabled: { control: 'boolean', text: { de: 'Nicht bedienbar', en: 'Not usable' } },
    set: {
      control: false,
      text: {
        de: 'Läuft, wenn ein anderer Wert gewählt wird',
        en: 'Runs when another value is chosen',
      },
    },
  },
};

export const Choosing = {
  parameters: { text: { de: ['Auswählen'], en: ['Choosing'] } },
  play: async ({ canvas, userEvent, args, globals }) => {
    const t = words({ globals });
    const button = field(canvas, globals);
    await userEvent.click(button);
    await expect(option(t('Businessplan', 'Business plan'))).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await userEvent.click(option(t('Rechnung', 'Invoice')));
    await expect(args.set).toHaveBeenLastCalledWith('invoice');
    await expect(screen.queryByRole('listbox')).toBeNull();
    await expect(button).toHaveFocus();
    // The same entry again changes nothing.
    await userEvent.keyboard('{Enter}{Enter}');
    await expect(args.set).toHaveBeenCalledTimes(1);
    // Letters lead to the entry, Escape leaves everything as it was.
    await userEvent.keyboard(t('v', 'c'));
    await expect(button).toHaveAttribute(
      'aria-activedescendant',
      option(t('Vertrag', 'Contract')).id
    );
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('listbox')).toBeNull();
    await userEvent.keyboard('{ArrowDown}{End}{Enter}');
    await expect(args.set).toHaveBeenLastCalledWith('contract');
    await userEvent.click(button);
    await userEvent.click(document.body);
    await expect(screen.queryByRole('listbox')).toBeNull();
  },
};

export const Groups = {
  parameters: {
    text: {
      de: ['Gruppen', 'Überschriften ordnen Einträge verschiedener Art.'],
      en: ['Groups', 'Headings sort entries of different kinds.'],
    },
  },
  render: (args, context) => {
    const t = words(context);
    return html`<${Kept}
      key=${context.globals.locale}
      label=${t('Zugriff auf', 'Access to')}
      set=${args.set}
      value=""
      options=${folders(t)}
    />`;
  },
  play: async ({ canvas, userEvent, args, globals }) => {
    const t = words({ globals });
    await userEvent.click(field(canvas, globals, 'Zugriff auf', 'Access to'));
    await expect(
      screen.getByRole('group', { name: t('Nur Ordner', 'Folders only') })
    ).toBeVisible();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await expect(args.set).toHaveBeenLastCalledWith('tax');
  },
};

export const LongList = {
  parameters: {
    text: {
      de: ['Lange Liste', 'Ab 13 Einträgen steht ein Suchfeld darüber.'],
      en: ['Long list', 'From 13 entries on there is a search field above.'],
    },
  },
  render: (args, context) =>
    html`<${Kept}
      label=${words(context)('Jahr', 'Year')}
      set=${args.set}
      value=${2026}
      options=${years}
      locale=${context.globals.locale}
    />`,
  play: async ({ canvas, userEvent, args, globals }) => {
    const button = field(canvas, globals, 'Jahr', 'Year');
    await userEvent.click(button);
    const search = screen.getByRole('combobox', {
      name: words({ globals })('Liste durchsuchen', 'Search the list'),
    });
    await waitFor(() => expect(search).toHaveFocus());
    await userEvent.type(search, '203');
    await expect(screen.getAllByRole('option')).toHaveLength(10);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.set).toHaveBeenLastCalledWith(2031);
    await expect(button).toHaveFocus();
  },
};

export const Adding = {
  parameters: {
    text: {
      de: ['Etwas hinzufügen', 'Das Feld nennt die Aufgabe und bleibt nach der Wahl leer.'],
      en: ['Adding something', 'The field names the task and stays empty after the choice.'],
    },
  },
  render: (args, context) => {
    const t = words(context);
    return html`<div style=${{ maxWidth: '360px' }}>
      <${Select}
        aria-label=${t('Label hinzufügen', 'Add a label')}
        placeholder=${t('Label hinzufügen …', 'Add a label …')}
        set=${args.set}
        options=${schemas(t)}
      />
    </div>`;
  },
};

export const Dense = {
  parameters: {
    text: {
      de: ['Dichte Leiste', 'Für die Werkzeugleiste des Editors.'],
      en: ['Dense bar', 'For the toolbar of the editor.'],
    },
  },
  render: (args, context) =>
    html`<${Select}
      class="rsel"
      aria-label="Schema"
      value="plan"
      set=${args.set}
      options=${schemas(words(context))}
    />`,
};

export const Disabled = {
  parameters: { text: { de: ['Gesperrt'], en: ['Disabled'] } },
  args: { disabled: true },
};
