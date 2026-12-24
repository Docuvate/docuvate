// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { docuvateThemeAttribute, themeCatalog } from '@docuvate/tokens';
import { Badge, Btn, Field, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

export default {
  title: 'Foundations/Themes',
  parameters: {
    docs: { description: { component: 'The same components in every theme, next to each other.' } },
  },
};

export const SideBySide = {
  render: () =>
    html`<div class="sb-grid">
      ${themeCatalog.map(
        (t) =>
          html`<section key=${t.id} class="sb-theme" ...${{ [docuvateThemeAttribute]: t.id }}>
          <h2>${t.label}</h2>
          <p class="muted">Fällig am 14. März</p>
          <div class="sb-row"><${Badge} tone="ok">Bereit</${Badge}><${Badge} tone="warn">Unsicher</${Badge}></div>
          <${Field} label="Titel" hint="So finden Sie es wieder."><input defaultValue="Rechnung Stadtwerke" /></${Field}>
          <div class="sb-row"><${Switch} on=${true} set=${() => {}} label=${'Erinnerung, ' + t.label} />Erinnerung</div>
          <div class="sb-row"><${Btn} kind="primary">Speichern</${Btn}><${Btn}>Abbrechen</${Btn}></div>
        </section>`
      )}
    </div>`,
};
