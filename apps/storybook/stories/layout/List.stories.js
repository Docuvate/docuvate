// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge, IconBtn } from '@docuvate/web-next/src/components/kit.js';
import { Card } from '@docuvate/web-next/src/components/parts.js';
import { Icon, html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Layout/List',
};

export const Entries = {
  parameters: { text: { de: ['Einträge mit Aktionen'], en: ['Entries with actions'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="rows box0">
      ${[
        [
          'calendar-days',
          t('Fristen erinnern', 'Remind of deadlines'),
          t('Eine Woche vorher', 'One week before'),
          true,
        ],
        [
          'folder-input',
          t('Rechnungen ablegen', 'File invoices'),
          t('In den Ordner Finanzen', 'Into the folder Finance'),
          false,
        ],
      ].map(
        ([icon, name, text, on]) =>
          html`<div key=${name} class="row"><span class="ic"><${Icon} n=${icon} s=${18} /></span><div><b>${name}</b><small>${text}</small></div><${Badge} tone=${on ? 'ok' : ''}>${on ? t('An', 'On') : t('Aus', 'Off')}</${Badge}><${IconBtn} n="pencil" label=${t('Bearbeiten: ', 'Edit: ') + name} /></div>`
      )}
    </div>`;
  },
};

export const Cards = {
  parameters: { text: { de: ['Karten'], en: ['Cards'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="tgrid">
      <${Card}
        icon="calendar-days"
        title=${html`<b>${t('Mietvertrag', 'Tenancy agreement')}</b>`}
        sub=${t('Version 1 aktiv', 'Version 1 active')}
        href="#schema"
        side=${html`<${IconBtn} n="pencil" label=${t('Bearbeiten', 'Edit')} />`}
      >
        <span>${t('Die ganze Karte öffnet den Eintrag.', 'The whole card opens the entry.')}</span>
      </${Card}>
    </div>`;
  },
};
