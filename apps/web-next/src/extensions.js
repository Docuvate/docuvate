// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Optional extension script (see docs/extensions.md). A deployment may ship `ext/web-next.js` next
 * to the app; without it nothing changes. The script is an ES module that exports
 *   settingsSections: [{ id, label, icon, scope: 'all' | 'admin', mount(container, ctx) -> cleanup }]
 *     available?(ctx) -> Promise<boolean>: leave the section out while its feature is not set up
 *   documentSections?, schemaSections?: the same without `scope`, in the properties of a document and
 *     as tabs of a schema; their ctx also has `documentId` or `schemaId`, for a document in `available` too
 *   pages?: [{ id, label, icon, words?, mount, available? }]: pages at `/<id>` with a place in the menu;
 *     `words` are more words the search finds them by
 *   folderSections?: the same with an `icon`, each as an entry in the menu of a folder that opens a
 *     dialog; their ctx also has `folderId` and `close()`
 *   rights?: (ctx) => Promise<{ folders: { id: { level, restricted } }, documents: { id: level }, may?, top? } | null>:
 *     what this person may do, 1 see, 2 edit, 3 manage; null: everything. `may` lists what they may do at all,
 *     such as 'documents.create' (null: everything), `top` their level where no folder is, new top folders need 2 (see state/model.js)
 *   beforeDelete?: (documentIds, ctx) => Promise<string | null>: why they cannot be deleted right now
 *   refused?: (error, ctx) => void: the API answered 402, `error.key` says why
 *   connectorNotice?: (ctx) => Promise<{ text, action, open(), locked } | null>: shown on the page of the
 *     connectors with a button `action` that runs `open`; when `locked`, so does connecting something new
 *   versions?: (ctx) => Promise<[{ label, version, revision }]>: its line at the edge of the settings and in the administration
 *   workspaceLabel?: (ctx) => Promise<string | null>
 *   errorTexts?: { key: text } for the error keys of its API
 *   step?: (name) => void: a step on the way to an account, 'signup_view' (the form shows) and 'signup_done';
 *     the module loads before anyone has signed in, for this
 *   startPage?: (ctx) => Promise<mount | null>: a page in front of the app; its mount also gets
 *     `close()` to go on to the app and `signOut()`
 * `ctx` is { api, toast, user, errorText }; sections also get `ask`, `nav(path)`, `refresh()` for the open tasks and the app's fields
 * as elements: `select(props)`, `number(props)`, `toggle(props)` and `date(props)` (props as in components/select.js,
 * components/numberField.js, `Switch` in components/kit.js and components/dateField.js, where `date` reports through
 * `commit`). Sections draw into their own container, so an extension needs no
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

/** Tells the extension, if there is one, that a step on the way to an account was taken. */
export const extensionStep = (name) =>
  loadWebExtension()
    .then((m) => m?.step?.(name))
    .catch(() => {});

/** Version and commit of this server, then those of the extension. What does not answer is left out. */
export async function loadVersions(ctx, extension = loadWebExtension()) {
  const parts = await Promise.allSettled([
    ctx.api('/settings/version').then((v) => [{ label: 'Community Edition', ...v }]),
    Promise.resolve(extension).then((m) => m?.versions?.(ctx) ?? []),
  ]);
  return parts.flatMap((p) => (p.status === 'fulfilled' ? p.value : []));
}

/** The one edition that runs here: that of the extension, or the Community Edition without one. */
export async function loadEdition(ctx, extension = loadWebExtension()) {
  try {
    const m = await extension;
    if (m?.versions) return (await m.versions(ctx)).at(-1) ?? null;
    return { label: 'Community Edition', ...(await ctx.api('/settings/version')) };
  } catch {
    return null;
  }
}

/** Why an extension does not let these documents go, or null. The API decides; this only says it early. */
export async function deletionNotice(documentIds, ctx, extension = loadWebExtension()) {
  try {
    return (await (await extension)?.beforeDelete?.(documentIds, ctx)) || null;
  } catch {
    return null;
  }
}

/** What this person may do, or null for everything. The API decides; the app only offers less. */
export async function loadRights(ctx, extension = loadWebExtension()) {
  try {
    return (await (await extension)?.rights?.(ctx)) ?? null;
  } catch {
    return null;
  }
}

/** What an extension has to say about connecting something, or null. The API decides; this only says it early. */
export async function connectorNotice(ctx, extension = loadWebExtension()) {
  try {
    return (await (await extension)?.connectorNotice?.(ctx)) || null;
  } catch {
    return null;
  }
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
