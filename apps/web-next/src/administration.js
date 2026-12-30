// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What an administration that runs as an app of its own takes from this app (docs/extensions.md,
 * "Administration at its own address"). Renames and removals need a matching change there. */
import { useEffect, useState } from 'react';

import { api } from './api/client.js';
import { html } from './lib/html.js';
import { useApp } from './state/context.js';
import { OAuthAppForm } from './screens/connectors/setup.js';

export { api, onUnauthorized } from './api/client.js';
export { getSession, initials, signOut } from './api/session.js';
export { CrashBoundary } from './components/crash.js';
export { ExtSection } from './components/extSection.js';
export { Ask, Btn, Empty, IconBtn, Menu } from './components/kit.js';
export { Toast } from './components/parts.js';
export { addTexts } from './i18n.js';
export { BASE, Icon, html } from './lib/html.js';
export { nav, useRoute } from './lib/router.js';
export { useTheme } from './lib/theme.js';
export { ResetPassword, SignIn } from './screens/auth.js';
export { SecureSignIn } from './screens/secureSignIn.js';
export { ADMIN_PAGES, AdminPage } from './screens/settings/adminPages.js';
export { Ctx } from './state/context.js';

const PROVIDER = { gmail: 'Google', outlook: 'Microsoft' };

/** Access to Google and Microsoft for this server. The app itself has it in the set-up of a connector. */
export function MailProviders() {
  const { A } = useApp();
  const [apps, setApps] = useState(null);
  const load = () =>
    api('/connectors/oauth/apps')
      .then((r) => setApps(r.apps))
      .catch((e) => {
        setApps([]);
        A.toast(e.message);
      });
  useEffect(() => {
    load();
  }, []);
  if (!apps) return html`<p class="muted">Wird geladen …</p>`;
  return apps.map(
    (app) =>
      html`<section key=${app.provider}>
        <h2 style=${{ fontSize: 'var(--dv-font-size-md)' }}>${PROVIDER[app.provider]}</h2>
        <p class="muted">
          ${app.configured ? 'Eingerichtet. Neue Zugangsdaten ersetzen die bisherigen.' : 'Noch nicht eingerichtet.'}
        </p>
        <${OAuthAppForm} plugin=${{ id: app.provider, auth: { oauth: app } }} onSaved=${load} />
      </section>`
  );
}
