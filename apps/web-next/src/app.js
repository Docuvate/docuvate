// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Session gate, frame and screen switch. */
import { useEffect, useState } from 'react';

import { api, onUnauthorized } from './api/client.js';
import { patchSettings } from './api/actions.js';
import { getSession } from './api/session.js';
import { loadWorkspace } from './api/workspace.js';
import { ExtPage, useExtension } from './components/extSection.js';
import { Help } from './components/help.js';
import { Ask, Btn } from './components/kit.js';
import { ImportDrawer, Palette, Sidebar, WindowDrop } from './components/shell.js';
import { Front, StartPage } from './components/startPage.js';
import { NotFound } from './components/ui.js';
import { loadWebExtension } from './extensions.js';
import { BASE, html } from './lib/html.js';
import { nav, useRoute } from './lib/router.js';
import { usePersisted } from './lib/store.js';
import { useTheme } from './lib/theme.js';
import { Agent, Agents } from './screens/agents.js';
import { Invite, ResetPassword, SignIn } from './screens/auth.js';
import { Automation, Automations } from './screens/automations.js';
import { Connectors } from './screens/connectors/Connectors.js';
import { DataViews } from './screens/dataviews.js';
import { Deadlines } from './screens/deadlines.js';
import { Editor } from './screens/editor/Editor.js';
import { Folders } from './screens/folders.js';
import { LabelsScreen } from './screens/labels.js';
import { Library } from './screens/library.js';
import { Marketplace } from './screens/marketplace.js';
import { Overview } from './screens/overview.js';
import { SecureSignIn } from './screens/secureSignIn.js';
import { SchemaEditor, SchemaLibrary, SchemaWizard } from './screens/schemas.js';
import { Settings } from './screens/settings/Settings.js';
import { Setup, SetupDialog } from './screens/setup.js';
import { SortList } from './screens/sort.js';
import { Tasks } from './screens/tasks.js';
import { Ctx, useApp } from './state/context.js';
import { can, canOpen, maySetUp } from './state/model.js';
import { useWorkspace } from './state/useWorkspace.js';
import { applyWorkspace } from './state/workspace.js';

export function Root() {
  const [session, setSession] = useState(undefined);
  const signedOut = () => setSession(null);
  useEffect(() => {
    // An extension may want to know which page shows, also before anyone has signed in.
    loadWebExtension();
    getSession()
      .then(setSession)
      .catch(signedOut);
    return onUnauthorized(signedOut);
  }, []);
  const first = useRoute()[0];
  // /register is the address of the form for a new account; whoever is signed in belongs in the app.
  useEffect(() => {
    if (session && first === 'register') nav('', { replace: true });
  }, [session, first]);
  if (first === 'reset-password') return html`<${ResetPassword} />`;
  if (first === 'invite') return html`<${Invite} />`;
  if (session === undefined) return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (!session) return html`<${SignIn} onSignedIn=${setSession} registration=${true} register=${first === 'register'} />`;
  return html`<${SecureSignIn} key=${session.user.id} onSignedOut=${signedOut}><${Workspace} user=${session.user} onSignedOut=${signedOut} onRenamed=${(name) => setSession({ ...session, user: { ...session.user, name } })} /></${SecureSignIn}>`;
}

/** The app of a person who may go on. */
function Workspace({ user, onSignedOut, onRenamed }) {
  const [ws, setWs] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const load = async () => {
    const w = await loadWorkspace();
    applyWorkspace(w);
    setWs(w);
  };
  const start = () => {
    setLoadError(null);
    // Looked up meanwhile, because the start page waits for it.
    loadWebExtension();
    load().catch((e) => setLoadError(e.message || 'Laden fehlgeschlagen'));
  };
  useEffect(start, []);
  if (loadError)
    return html`<div class="boot">
      Arbeitsbereich konnte nicht geladen werden: ${loadError}
      <${Btn} kind="sm" onClick=${start}>Erneut versuchen</${Btn}>
    </div>`;
  if (!ws) return html`<div class="boot">Arbeitsbereich wird geladen …</div>`;
  return html`<${StartPage} user=${user} onSignedOut=${onSignedOut}><${FirstStart} workspace=${ws} reload=${load}><${App} user=${user} workspace=${ws} onSignedOut=${onSignedOut} onRenamed=${onRenamed} /></${FirstStart}></${StartPage}>`;
}

/** The guided set-up in front of the app, once for each person. */
function FirstStart({ workspace, reload, children }) {
  const { settings } = workspace;
  const [open, setOpen] = useState(!settings.setupSeen && maySetUp(workspace));
  if (!open) return children;
  const leave = async (changed) => {
    // Failing to remember it, or to load the changes yet, must not keep anyone out.
    await Promise.allSettled([patchSettings({ setupSeen: true }), changed && reload()]);
    setOpen(false);
  };
  return html`<${Front} themePreference=${settings.themePreference}><${Setup} workspace=${workspace} onLeave=${leave} /></${Front}>`;
}

/** The list leaves out some documents (or is older than the link): ask the server before giving up. */
function LinkedDocument({ id }) {
  const { A } = useApp();
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    A.openLinked(id).then((found) => setMissing(!found));
  }, [id]);
  if (!missing) return html`<div class="boot">Dokument wird geladen …</div>`;
  return html`<${NotFound}
    crumbs=${[{ t: 'Dokumente', href: BASE + 'documents' }, { t: 'Nicht gefunden' }]}
    title="Dokument nicht gefunden"
    text="Es wurde gelöscht, oder Sie haben keinen Zugriff darauf."
    back="documents"
    backLabel="Zu den Dokumenten"
  />`;
}

/** The page in the menu that a screen belongs to. */
const PAGE_OF = { automation: 'automations', agent: 'agents', schema: 'schemas' };
/** Addresses of screens that have moved; bookmarks and old mails keep working. */
const MOVED = { inbox: 'tasks', review: 'tasks', duplicates: 'tasks' };

function App({ user, workspace, onSignedOut, onRenamed }) {
  const route = useRoute();
  const { theme, dark, setTheme } = useTheme();
  const w = useWorkspace(workspace, onSignedOut);
  const [palette, setPalette] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  // null, or what the set-up opened over the app begins with.
  const [setup, setSetup] = useState(null);
  const [navOpen, setNavOpen] = useState(false);
  const [openSection, setOpenSection] = useState(null);
  const [hint, setHint] = usePersisted('hint', true);
  const [isAdmin, setIsAdmin] = useState(false);
  const pages = useExtension('pages', user);
  const path = route.join('/');
  useEffect(() => {
    api('/admin/access')
      .then((a) => setIsAdmin(!!a.isAdministrator))
      .catch(() => {});
    // The appearance follows the account, so a new device starts as the person likes it.
    if (w.S.settings.themePreference) setTheme(w.S.settings.themePreference);
  }, []);
  useEffect(() => {
    setNavOpen(false);
  }, [path]);
  const [r0, r1, r2] = route;
  useEffect(() => {
    if (MOVED[r0]) nav(MOVED[r0], { replace: true });
  }, [r0]);
  // Lists hold no text and no suggestions; the document itself is loaded when someone opens it.
  const openDoc = r0 === 'doc' ? r1 : null;
  useEffect(() => {
    if (openDoc && w.S.docs.some((d) => d.id === openDoc)) w.reload(openDoc).catch(() => {});
  }, [openDoc]);
  const A = {
    ...w.A,
    setPalette,
    setImportOpen,
    setSetup,
    setNavOpen,
    setHint,
    openSection: setOpenSection,
    renamed: onRenamed,
    setTheme(next) {
      setTheme(next);
      w.A.saveSettings({ themePreference: next });
    },
  };
  const S = {
    ...w.S,
    route,
    theme,
    dark,
    navOpen,
    importOpen,
    setup,
    openSection,
    hint,
    isAdmin,
    pages: pages ?? [],
    user,
  };
  useEffect(() => {
    function onKey(e) {
      if (setup) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (
        e.key.toLowerCase() === 'i' &&
        !e.target.closest('input,textarea,[role=combobox],[role=dialog]') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !['doc', 'tasks'].includes(r0) &&
        can(w.S, 'documents.create')
      )
        setImportOpen(true);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [r0, setup]);
  const leaveSetup = (changed) => {
    setSetup(null);
    if (changed) w.A.refreshAll().catch((e) => w.A.toast(e.message));
  };
  const page = pages?.find((p) => p.id === r0);
  let screen;
  if (!canOpen(w.S, PAGE_OF[r0] ?? r0))
    screen = html`<${NotFound}
      crumbs=${[{ t: 'Kein Zugriff' }]}
      title="Kein Zugriff"
      text="Dafür fehlt Ihnen das Recht."
    />`;
  else if (r0 === 'overview') screen = html`<${Overview} />`;
  else if (r0 === 'doc' && w.S.docs.find((d) => d.id === r1))
    screen = html`<${Editor} key=${r1} docId=${r1} focusKey=${r2} />`;
  else if (r0 === 'doc') screen = html`<${LinkedDocument} key=${r1} id=${r1} />`;
  else if (r0 === 'documents') screen = html`<${Library} scope=${r1} id=${r2} />`;
  else if (r0 === 'folders') screen = html`<${Folders} id=${r1} />`;
  else if (r0 === 'data') screen = html`<${DataViews} key=${r1} sub=${r1} />`;
  else if (r0 === 'deadlines') screen = html`<${Deadlines} />`;
  else if (r0 === 'tasks' && r1 === 'sort') screen = html`<${SortList} />`;
  else if (r0 === 'tasks' || MOVED[r0]) screen = html`<${Tasks} docId=${r1} only=${r2} />`;
  else if (r0 === 'automations') screen = html`<${Automations} create=${r1 === 'new'} />`;
  else if (r0 === 'automation') screen = html`<${Automation} key=${r1} id=${r1} tab=${r2} />`;
  else if (r0 === 'agents') screen = html`<${Agents} />`;
  else if (r0 === 'agent') screen = html`<${Agent} key=${r1} id=${r1} />`;
  else if (r0 === 'schemas' && r1 === 'wizard') screen = html`<${SchemaWizard} />`;
  else if (r0 === 'marketplace' || (r0 === 'schemas' && r1 === 'gallery'))
    screen = html`<${Marketplace}
      key=${'m-' + r1}
      tab=${['labels', 'automations'].includes(r1) ? r1 : 'schemas'}
    />`;
  else if (r0 === 'schemas') screen = html`<${SchemaLibrary} sub=${r1} />`;
  else if (r0 === 'schema') screen = html`<${SchemaEditor} key=${r1} id=${r1} sub=${r2} />`;
  else if (r0 === 'labels') screen = html`<${LabelsScreen} />`;
  else if (r0 === 'connectors') screen = html`<${Connectors} />`;
  else if (r0 === 'settings') screen = html`<${Settings} sub=${r1} />`;
  else if (r0 === 'admin') screen = html`<${Settings} sub=${r1} area="admin" />`;
  else if (page) screen = html`<${ExtPage} key=${page.id} page=${page} />`;
  else if (!pages) screen = html`<div class="boot">Seite wird geladen …</div>`;
  else screen = html`<${NotFound} />`;
  return html`<${Ctx.Provider} value=${{ S, A, route }}><div class="app"><${Sidebar} /><main class="main">${screen}<${Help} toast=${w.toast} onCloseToast=${() => w.setToast(null)} /></main></div>
    ${palette ? html`<${Palette} />` : null}${importOpen ? html`<${ImportDrawer} />` : null}<${WindowDrop} />
    ${setup ? html`<${SetupDialog} offer=${setup.offer} workspace=${w.S} onLeave=${leaveSetup} />` : null}
    ${w.question ? html`<${Ask} o=${w.question} onClose=${() => w.setQuestion(null)} />` : null}
  </${Ctx.Provider}>`;
}
