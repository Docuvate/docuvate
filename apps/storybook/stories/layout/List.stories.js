// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge, IconBtn } from '@docuvate/web-next/src/components/kit.js';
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
