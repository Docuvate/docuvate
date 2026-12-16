// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Optional extension script (see docs/extensions.md). A deployment may ship `ext/web-next.js` next
 * to the app; without it nothing changes. The script is an ES module that exports
 *   settingsSections: [{ id, label, icon, scope: 'all' | 'admin', mount(container, ctx) -> cleanup }]
 *   workspaceLabel?: (ctx) => Promise<string | null>
 * `ctx` is { api, toast, user, errorText }. Sections draw into their own container, so an extension needs no
 * access to this app's React. */
const BASE = import.meta.env.BASE_URL;

/** The extension module, or null when this deployment has none. */
export async function loadWebExtension() {
  const url = BASE + 'ext/web-next.js';
  try {
    const head = await fetch(url, { method: 'HEAD', credentials: 'same-origin' });
    // Without an extension the SPA fallback answers with HTML.
    if (!head.ok || !(head.headers.get('content-type') || '').includes('javascript')) return null;
    return await import(/* @vite-ignore */ url);
  } catch {
    return null;
  }
}
