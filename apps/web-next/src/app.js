// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Session gate, frame and screen switch. */
import React, { useEffect, useState } from 'react';

import { api, onUnauthorized } from './api/client.js';
import { getSession } from './api/session.js';
import { loadWorkspace } from './api/workspace.js';
import { Strip } from './components/help.js';
import { Ask } from './components/kit.js';
import { ImportDrawer, Palette, Sidebar } from './components/shell.js';
import { NotFound } from './components/ui.js';
import { reportError } from './error-reporting.js';
import { BASE, html } from './lib/html.js';
import { nav, useRoute } from './lib/router.js';
import { usePersisted } from './lib/store.js';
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
import { SchemaEditor, SchemaLibrary, SchemaWizard } from './screens/schemas.js';
import { Settings } from './screens/settings/Settings.js';
import { Tasks } from './screens/tasks.js';
import { Ctx, useApp } from './state/context.js';
import { useWorkspace } from './state/useWorkspace.js';
import { applyWorkspace } from './state/workspace.js';

export function Root() {
  const [session, setSession] = useState(undefined);
  const [ws, setWs] = useState(null);
  const [loadError, setLoadError] = useState(null);
  useEffect(() => {
    getSession()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);
  useEffect(
    () =>
      onUnauthorized(() => {
        setSession(null);
        setWs(null);
      }),
    []
  );
  useEffect(() => {
    if (!session) return;
    setLoadError(null);
    loadWorkspace()
      .then((w) => {
        applyWorkspace(w);
        setWs(w);
      })
      .catch((e) => setLoadError(e.message || 'Laden fehlgeschlagen'));
  }, [session]);
  const first = useRoute()[0];
  if (first === 'reset-password') return html`<${ResetPassword} />`;
  if (first === 'invite') return html`<${Invite} />`;
  if (session === undefined) return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (!session) return html`<${SignIn} onSignedIn=${setSession} />`;
  if (loadError)
    return html`<div class="boot">Arbeitsbereich konnte nicht geladen werden: ${loadError} <button class="btn sm" onClick=${() => setSession({ ...session })}>Erneut versuchen</button></div>`;
  if (!ws) return html`<div class="boot">Arbeitsbereich wird geladen …</div>`;
  return html`<${App} session=${session} workspace=${ws} onSignedOut=${() => {
    setSession(null);
    setWs(null);
  }} />`;
}

/** 'light', 'dark' or 'system'; the last one follows the device. */
function useTheme() {
  const [theme, setTheme] = usePersisted('theme', 'system');
  const [deviceDark, setDeviceDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches
  );
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)');
    const on = () => setDeviceDark(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  const dark = theme === 'system' ? deviceDark : theme === 'dark';
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  return { theme, dark, setTheme };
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
    text="Es wurde gelöscht oder gehört zu einem anderen Arbeitsbereich."
    back="documents"
    backLabel="Zu den Dokumenten"
  />`;
}

/** Addresses of screens that have moved; bookmarks and old mails keep working. */
const MOVED = { inbox: 'tasks', review: 'tasks', duplicates: 'tasks' };

function App({ session, workspace, onSignedOut }) {
  const route = useRoute();
  const { theme, dark, setTheme } = useTheme();
  const w = useWorkspace(workspace, onSignedOut);
  const [palette, setPalette] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [openSection, setOpenSection] = useState(null);
  const [hint, setHint] = usePersisted('hint', true);
  const [isAdmin, setIsAdmin] = useState(false);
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
    setNavOpen,
    hideHint: () => setHint(false),
    openSection: setOpenSection,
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
    openSection,
    hint,
    isAdmin,
    user: session.user,
  };
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (
        e.key.toLowerCase() === 'i' &&
        !e.target.closest('input,textarea,select,[role=dialog]') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !['doc', 'tasks'].includes(r0)
      )
        setImportOpen(true);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [r0]);
  let screen;
  if (r0 === 'overview') screen = html`<${Overview} />`;
  else if (r0 === 'doc' && w.S.docs.find((d) => d.id === r1))
    screen = html`<${Editor} key=${r1} docId=${r1} focusKey=${r2} />`;
  else if (r0 === 'doc') screen = html`<${LinkedDocument} key=${r1} id=${r1} />`;
  else if (r0 === 'documents') screen = html`<${Library} scope=${r1} id=${r2} />`;
  else if (r0 === 'folders') screen = html`<${Folders} id=${r1} />`;
  else if (r0 === 'data') screen = html`<${DataViews} key=${r1} sub=${r1} />`;
  else if (r0 === 'deadlines') screen = html`<${Deadlines} />`;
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
  else screen = html`<${NotFound} />`;
  return html`<${Ctx.Provider} value=${{ S, A, route }}><div class="app"><${Sidebar} /><main class="main">${screen}<${Strip} toast=${w.toast} onCloseToast=${() => w.setToast(null)} /></main></div>
    ${palette ? html`<${Palette} />` : null}${importOpen ? html`<${ImportDrawer} />` : null}
    ${w.question ? html`<${Ask} o=${w.question} onClose=${() => w.setQuestion(null)} />` : null}
  </${Ctx.Provider}>`;
}

/* A render error must not leave a blank page: report it, keep the user's place, offer a reload. */
export class CrashBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    reportError(error);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return html`<div class="empty" style=${{ marginTop: '18vh' }}><h3>Hier ist etwas schiefgelaufen</h3><p>Der Fehler wurde gemeldet. Ihre gespeicherten Daten sind nicht betroffen.</p><div style=${{ display: 'flex', gap: 8, justifyContent: 'center' }}><button class="btn primary" onClick=${() => location.reload()}>Neu laden</button><a class="btn" href=${BASE}>Zur Startseite</a></div></div>`;
  }
}
