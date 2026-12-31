// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge, Btn } from '@docuvate/web-next/src/components/kit.js';
import { OwnerForm, RecoveryCodes } from '@docuvate/web-next/src/components/signInMethods.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { Group, Row } from '@docuvate/web-next/src/screens/settings/row.js';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

const CODES = ['7kq2m-x9hrd', 'p3vwn-t6bzc', 'h8fjy-2mgqs', 'c5rxk-w4ndp'];

export default {
  title: 'Patterns/Sign-in methods',
};

function Passkeys({ remove }) {
  const [open, setOpen] = useState(false);
  return html`<${Group}
    n="Passkeys"
    badge=${html`<${Badge} tone="ok">1 aktiv</${Badge}>`}
    d="Anmelden ohne Passwort, mit Fingerabdruck, Gesicht oder Geräte-PIN."
    act=${html`<${Btn} kind="sm danger" aria-expanded=${open} onClick=${() => setOpen(!open)}>Entfernen</${Btn}>`}
  >
    ${open && html`<${OwnerForm} text="Passkey „Safari auf iPhone“ entfernen?" cta="Entfernen" danger go=${remove} cancel=${() => setOpen(false)} />`}
  </${Group}>`;
}

export const Setting = {
  parameters: { text: { de: ['Eine Einstellung'], en: ['One setting'] } },
  render: () =>
    html`<${Row} n="Zeitzone" d="Erinnerungen kommen morgens nach dieser Uhr."><span>Europe/Berlin (UTC+1)</span></${Row}>`,
};

export const Password = {
  args: {
    remove: fn(async () => {
      throw new Error('Das Passwort stimmt nicht.');
    }),
  },
  parameters: { text: { de: ['Passwort vor einer Änderung'], en: ['Password before a change'] } },
  render: ({ remove }) => html`<${Passkeys} remove=${remove} />`,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Entfernen' }));
    await userEvent.type(canvas.getByLabelText('Passwort'), 'falsch{enter}');
    await expect(args.remove).toHaveBeenCalledWith({ password: 'falsch' });
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Das Passwort stimmt nicht.');
  },
};

export const Recovery = {
  args: { done: fn() },
  parameters: { text: { de: ['Wiederherstellungscodes'], en: ['Recovery codes'] } },
  render: ({ done }) => html`<${RecoveryCodes} codes=${CODES} cta="Abschließen" done=${done} />`,
  play: async ({ args, canvas, userEvent }) => {
    const finish = canvas.getByRole('button', { name: 'Abschließen' });
    await expect(finish).toBeDisabled();
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Ich habe die Codes gesichert.' }));
    await userEvent.click(finish);
    await expect(args.done).toHaveBeenCalled();
  },
};
