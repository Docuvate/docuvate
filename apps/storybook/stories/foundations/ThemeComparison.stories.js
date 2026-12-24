// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { docuvateThemeAttribute, themeCatalog } from '@docuvate/tokens';
import { Badge, Btn, Field, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Foundations/Theme comparison',
};

export const SideBySide = {
  parameters: { text: { de: ['Nebeneinander'], en: ['Side by side'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-grid">
      ${themeCatalog.map(
        (theme) =>
          html`<section key=${theme.id} class="sb-theme" ...${{ [docuvateThemeAttribute]: theme.id }}>
          <h3>${theme.label}</h3>
          <p class="muted">${t('Fällig am 14. März', 'Due on 14 March')}</p>
          <div class="sb-row"><${Badge} tone="ok">${t('Bereit', 'Ready')}</${Badge}><${Badge} tone="warn">${t('Unsicher', 'Uncertain')}</${Badge}></div>
          <${Field} label=${t('Titel', 'Title')} hint=${t('So finden Sie es wieder.', 'This is how you find it again.')}><input defaultValue=${t('Rechnung Stadtwerke', 'City utilities invoice')} /></${Field}>
          <div class="sb-row"><${Switch} on=${true} set=${() => {}} label=${t('Erinnerung', 'Reminder') + ', ' + theme.label} />${t('Erinnerung', 'Reminder')}</div>
          <div class="sb-row"><${Btn} kind="primary">${t('Speichern', 'Save')}</${Btn}><${Btn}>${t('Abbrechen', 'Cancel')}</${Btn}></div>
        </section>`
      )}
    </div>`;
  },
};
