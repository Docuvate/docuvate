// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* An extension may put a page of its own in front of the app (see extensions.js). Without one the
 * app shows as soon as that is known, so nobody sees the app for a moment before the page. */
import { useEffect, useRef, useState } from 'react';

import { api, onRefused } from '../api/client.js';
import { signOut } from '../api/session.js';
import { loadWebExtension } from '../extensions.js';
import { addTexts, errorText } from '../i18n.js';
import { html } from '../lib/html.js';
import { useTheme } from '../lib/theme.js';

/** The longest the app waits for the page. A page that comes later still opens. */
const PATIENCE_MS = 3000;

/** A page in front of the app, which is not there yet to set the appearance. */
export function Front({ pageRef, themePreference, children }) {
  const { setTheme } = useTheme();
  useEffect(() => {
    if (themePreference) setTheme(themePreference);
  }, []);
  return html`<main class="ext-start" ref=${pageRef}>${children}</main>`;
}

export function StartPage({ user, onSignedOut, children }) {
  // undefined: not known yet
  const [mount, setMount] = useState(undefined);
  const box = useRef(null);
  useEffect(() => {
    let alive = true;
    const settle = () => alive && setMount((page) => page ?? null);
    const timer = setTimeout(settle, PATIENCE_MS);
    loadWebExtension()
      .then((m) => {
        addTexts(m?.errorTexts);
        return m?.startPage?.({ api, user });
      })
      .then((page) => alive && page && setMount(() => page))
      .catch(() => {})
      .then(settle);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [user.id]);
  useEffect(
    () =>
      onRefused((error) => {
        loadWebExtension()
          .then((m) => m?.refused?.(error, { api, user, errorText }))
          .catch(() => {});
      }),
    [user.id]
  );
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
  if (mount === undefined) return html`<div class="boot">Arbeitsbereich wird geladen …</div>`;
  return mount ? html`<${Front} pageRef=${box} />` : children;
}
