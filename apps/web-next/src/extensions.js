// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Optional extension script (see docs/extensions.md). A deployment may ship `ext/web-next.js` next
 * to the app; without it nothing changes. The script is an ES module that exports
 *   settingsSections: [{ id, label, icon, scope: 'all' | 'admin', mount(container, ctx) -> cleanup }]
 *     available?(ctx) -> Promise<boolean>: leave the section out while its feature is not set up
 *   versions?: (ctx) => Promise<[{ label, version, revision }]>: its lines under „Version“ in the settings
 *   workspaceLabel?: (ctx) => Promise<string | null>
 *   errorTexts?: { key: text } for the error keys of its API
 *   startPage?: (ctx) => Promise<mount | null>: a page in front of the app; its mount also gets
 *     `close()` to go on to the app and `signOut()`
 * `ctx` is { api, toast, user, errorText }; sections also get `ask` and `select(props)`, which returns an
 * element with the app's dropdown (props as in components/select.js). Sections draw into their own container, so an extension needs no
 * access to this app's React. */
const BASE = import.meta.env?.BASE_URL ?? '/';

let loaded;
/** The extension module, or null when this deployment has none. Looked up once per page load. */
export const loadWebExtension = () => (loaded ??= load());

async function load() {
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

/** Version and commit of this server, then those of the extension. What does not answer is left out. */
export async function loadVersions(ctx, extension = loadWebExtension()) {
  const parts = await Promise.allSettled([
    ctx.api('/settings/version').then((v) => [{ label: 'Community Edition', ...v }]),
    Promise.resolve(extension).then((m) => m?.versions?.(ctx) ?? []),
  ]);
  return parts.flatMap((p) => (p.status === 'fulfilled' ? p.value : []));
}

/** Sections this person sees: a section may say that it is not available right now. */
export async function availableSections(sections, ctx) {
  const shown = await Promise.all(
    sections.map(async (section) => {
      try {
        return section.available ? await section.available(ctx) : true;
      } catch {
        return false;
      }
    })
  );
  return sections.filter((_, i) => shown[i]);
}
