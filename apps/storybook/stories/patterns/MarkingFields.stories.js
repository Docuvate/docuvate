// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { allFields } from '@docuvate/web-next/src/editor/marks.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { FieldStrip } from '@docuvate/web-next/src/screens/editor/Ribbon.js';
import { MarkCard } from '@docuvate/web-next/src/screens/editor/marking.js';
import { useRef, useState } from 'react';
import { expect, fn, screen } from 'storybook/test';

const SCHEMA = {
  fields: [
    { key: 'number', name: 'Rechnungsnummer', type: 'text' },
    { key: 'day', name: 'Rechnungsdatum', type: 'date' },
    { key: 'net', name: 'Nettobetrag', type: 'currency' },
    { key: 'vat', name: 'Umsatzsteuer', type: 'currency' },
    { key: 'customer', name: 'Kundennummer', type: 'text' },
  ],
};
const DOC = {
  fields: [
    {
      key: 'number',
      label: 'Rechnungsnummer',
      type: 'text',
      value: 'RE-2026-118',
      raw: 'RE-2026-118',
      conf: 0.97,
      st: 'confirmed',
    },
    { key: 'day', label: 'Rechnungsdatum', type: 'date', value: null, raw: null, st: 'missing' },
  ],
};
const FIELDS = allFields(DOC, SCHEMA);

export default {
  title: 'Patterns/Marking fields',
};

function Strip() {
  const [key, setKey] = useState('day');
  return html`<${FieldStrip} fields=${FIELDS} value=${key} pick=${setKey} />`;
}

export const Fields = {
  parameters: { text: { de: ['Alle Felder des Schemas'], en: ['All fields of the schema'] } },
  render: () => html`<${Strip} />`,
  play: async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('button', { name: /Nettobetrag/ });
    await userEvent.click(field);
    await expect(field).toHaveAttribute('aria-pressed', 'true');
  },
};

function Card({ text, save }) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  return html`<div
      ref=${(el) => {
        anchor.current = el;
        if (el && !open) setOpen(true);
      }}
    >
      <b>${text}</b>
    </div>
    ${open ? html`<${MarkCard} anchor=${anchor} text=${text} fields=${FIELDS} save=${save} close=${() => {}} />` : null}`;
}

export const WhichField = {
  args: { save: fn() },
  parameters: {
    text: { de: ['Welches Feld ist das?'], en: ['Which field is this?'] },
    docs: { story: { inline: false, height: '360px' } },
  },
  render: ({ save }) => html`<${Card} text="84,20 €" save=${save} />`,
  play: async ({ args, userEvent }) => {
    const [first] = await screen.findAllByRole('option');
    await expect(first).toHaveTextContent('Nettobetrag');
    await userEvent.click(screen.getByRole('option', { name: /Rechnungsdatum/ }));
    // An amount is no date: the card asks instead of saving it.
    await expect(await screen.findByText('Das ist kein Datum.')).toBeVisible();
    await expect(args.save).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Anderes Feld' }));
    await userEvent.click(await screen.findByRole('option', { name: /Umsatzsteuer/ }));
    await expect(args.save).toHaveBeenCalledWith('vat');
  },
};
