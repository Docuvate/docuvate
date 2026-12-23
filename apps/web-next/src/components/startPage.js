// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* An extension may put a page of its own in front of the app (see extensions.js). Without one the
 * app shows at once and nothing waits. */
import { useEffect, useRef, useState } from 'react';

import { api } from '../api/client.js';
import { signOut } from '../api/session.js';
import { loadWebExtension } from '../extensions.js';
import { addTexts, errorText } from '../i18n.js';
import { html } from '../lib/html.js';

export function StartPage({ user, onSignedOut, children }) {
  const [mount, setMount] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    let alive = true;
    loadWebExtension()
      .then((m) => {
        addTexts(m?.errorTexts);
        return m?.startPage?.({ api, user });
      })
      .then((page) => alive && page && setMount(() => page))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user.id]);
  useEffect(() => {
    if (!mount || !box.current) return undefined;
    return mount(box.current, {
      api,
      user,
      errorText,
      close: () => setMount(null),
      signOut: () => signOut().then(onSignedOut),
    });
  }, [mount]);
  return mount ? html`<main class="ext-start" ref=${box}></main>` : children;
}
