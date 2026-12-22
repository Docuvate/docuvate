// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Path routing, including redirects for old hash links. */
import { useEffect, useState } from 'react';

import { BASE } from './html.js';

/* Path routing: /documents, /doc/<id>, /settings/<area>. Same-origin links are intercepted so a click
 * changes the path without reloading the page; old #-links (from mails or bookmarks) are converted on load. */
const pathOf = () =>
  decodeURIComponent(location.pathname.slice(BASE.length - 1)).replace(/^\/+|\/+$/g, '');

export function nav(path, { replace = false } = {}) {
  const target = BASE + path.replace(/^\/+/, '');
  if (location.pathname + location.search !== target)
    history[replace ? 'replaceState' : 'pushState'](null, '', target);
  window.dispatchEvent(new Event('docuvate:navigate'));
}

function useLocation() {
  const [, bump] = useState(0);
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    window.addEventListener('popstate', on);
    window.addEventListener('docuvate:navigate', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('docuvate:navigate', on);
    };
  }, []);
  return location.pathname + location.search;
}

export function useRoute() {
  useLocation();
  return (pathOf() || 'overview').split('/');
}

export const queryParam = (k) => new URLSearchParams(location.search).get(k) || '';

function adoptLegacyHash() {
  const h = location.hash.replace(/^#\/?/, '');
  if (!h) return;
  history.replaceState(null, '', BASE + h.replace(/^\/+/, ''));
}

adoptLegacyHash();

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
    return;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (
    u.origin !== location.origin ||
    !u.pathname.startsWith(BASE) ||
    u.pathname.startsWith(BASE + 'api/') ||
    u.pathname.startsWith(BASE + 'classic/')
  )
    return;
  e.preventDefault();
  nav(u.pathname.slice(BASE.length) + u.search);
});
