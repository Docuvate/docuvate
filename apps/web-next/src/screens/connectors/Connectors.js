// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Connector list. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { Topbar } from '../../components/shell.js';
import { t } from '../../i18n.js';
import { fmtDate } from '../../lib/format.js';
import { Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { ConnectorSources, PaperlessImport, SCOPE_PLUGINS } from './imports.js';
import { ConnectorSetup, GMAIL_PRESET, SftpInbox } from './setup.js';

/* ---------- connectors ---------- */
const PLUGIN_ICON = {
  gmail: 'mail',
  outlook: 'mail',
  imap: 'inbox',
  paperless: 'archive',
  home_assistant: 'house',
  amazon_s3: 'cloud',
  sftp_fetch: 'server',
};

export const pluginName = (p) => t(p.labelKey) || p.id;

export function Connectors() {
  const { A } = useApp();
  const [data, setData] = useState(null);
  const [setup, setSetup] = useState(null);
  const [edit, setEdit] = useState(null);
  const [sources, setSources] = useState(null);
  const [paperless, setPaperless] = useState(null);
  const load = () =>
    Promise.all([api('/connectors/catalog'), api('/connectors/installations')])
      .then(([c, i]) =>
        setData({
          plugins: c.plugins,
          admin: !!c.viewerIsServerAdmin,
          installs: i.installations ?? [],
        })
      )
      .catch((e) => setData({ error: e.message }));
  useEffect(() => {
    load();
    const q = new URLSearchParams(location.search);
    if (q.get('oauth') === 'success') A.toast('Konto verbunden.');
    else if (q.get('oauth') === 'error') A.toast('Verbindung abgebrochen.');
  }, []);
  const plugin = (id) => data?.plugins?.find((p) => p.id === id);
  async function rename(c, name) {
    try {
      await api(`/connectors/installations/${c.id}`, {
        method: 'PATCH',
        body: { displayName: name },
      });
      load();
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
    }
  }
  async function remove(c) {
    try {
      await api(`/connectors/installations/${c.id}`, { method: 'DELETE' });
      A.toast(`„${c.displayName}“ getrennt. Importierte Dokumente bleiben.`);
      setEdit(null);
      load();
    } catch (e) {
      A.toast('Nicht getrennt: ' + e.message);
    }
  }
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Konnektoren' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Konnektoren</h1><p>Woher Dokumente kommen und wohin veröffentlichte Daten gehen.</p></div></div>
    ${
      !data
        ? html`<p class="muted">Wird geladen …</p>`
        : data.error
          ? html`<div class="reason">
              <${Icon} n="triangle-alert" c="var(--err)" /><span
                >Konnektoren konnten nicht geladen werden: ${data.error}</span
              >
            </div>`
          : html` <div class="section-t" style=${{ marginTop: 0 }}>Meine Verbindungen</div>
              ${
                data.installs.length
                  ? html`<section class="panel" style=${{ marginBottom: 18 }}>
                      ${data.installs.map(
                        (c) =>
                          html`<div key=${c.id} class="conn">
                            <div class="ic"><${Icon} n=${PLUGIN_ICON[c.pluginId] ?? 'plug'} /></div>
                            <div style=${{ flex: 1 }}>
                              ${
                                edit === c.id
                                  ? html`<input
                                      class="input"
                                      autofocus
                                      aria-label="Name"
                                      defaultValue=${c.displayName}
                                      onBlur=${(e) => {
                                        if (
                                          e.target.value.trim() &&
                                          e.target.value !== c.displayName
                                        )
                                          rename(c, e.target.value.trim());
                                        setEdit(null);
                                      }}
                                      onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()}
                                    />`
                                  : html`<div style=${{ fontWeight: 600 }}>${c.displayName}</div>`
                              }
                              <div class="muted" style=${{ fontSize: 12 }}>
                                ${plugin(c.pluginId) ? pluginName(plugin(c.pluginId)) : c.pluginId}${c.enabled === false ? ' · pausiert' : ''}
                                · seit
                                ${fmtDate(c.createdAt.slice(0, 10))}${c.sync?.lastRunAt ? ' · zuletzt abgerufen ' + fmtDate(c.sync.lastRunAt.slice(0, 10)) : ''}
                              </div>
                              ${c.sync?.lastErrorKey ? html`<div class="signin-error" role="status" style=${{ fontSize: 12, marginTop: 2 }}>${t(c.sync.lastErrorKey) || c.sync.lastErrorKey}</div>` : null}
                            </div>
                            <span style=${{ display: 'flex', gap: 6 }}
                              >${SCOPE_PLUGINS.includes(c.pluginId) ? html`<button class="btn sm" onClick=${() => setSources(c)}>Quellen</button>` : null}${c.pluginId === 'paperless' ? html`<button class="btn sm" onClick=${() => setPaperless(c)}>Import</button>` : null}<button
                                class="btn sm"
                                onClick=${() => setEdit(c.id)}
                              >
                                Umbenennen</button
                              ><button
                                class="btn sm danger"
                                onClick=${() => A.ask(`„${c.displayName}“ trennen?`, 'Docuvate holt dort nichts mehr ab und gibt nichts mehr weiter. Importierte Dokumente bleiben.', () => remove(c), 'Trennen')}
                              >
                                Trennen
                              </button></span
                            >
                          </div>`
                      )}
                    </section>`
                  : html`<p class="muted" style=${{ marginBottom: 18 }}>
                      Noch keine Verbindung eingerichtet.
                    </p>`
              }
              <${SftpInbox} />
              <div class="section-t">Verfügbar</div>
              <div class="cat">
                ${data.plugins.map(
                  (k) =>
                    html`<div key=${k.id} class="item">
                      <div style=${{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <${Icon} n=${PLUGIN_ICON[k.id] ?? 'plug'} /><b>${pluginName(k)}</b
                        ><span class="muted" style=${{ marginLeft: 'auto', fontSize: 12 }}
                          >${(k.capabilities || []).map((x) => (x === 'source' ? 'Import' : 'Export')).join(' · ')}</span
                        >
                      </div>
                      <div class="t2" style=${{ fontSize: 12.5 }}>${t(k.descriptionKey)}</div>
                      <button
                        class="btn sm"
                        style=${{ justifySelf: 'start' }}
                        onClick=${() => (k.id === 'gmail' ? Promise.all([api('/connectors/plugins/imap'), api('/connectors/plugins/gmail')]).then(([imap, gmail]) => ({ ...imap, preset: GMAIL_PRESET, oauthAlternative: gmail })) : api('/connectors/plugins/' + k.id)).then((p) => setSetup(p)).catch((e) => A.toast(e.message))}
                      >
                        ${data.installs.some((c) => c.pluginId === k.id) && ['gmail', 'outlook', 'imap'].includes(k.id) ? 'Weiteres Konto verbinden' : 'Einrichten'}
                      </button>
                    </div>`
                )}
              </div>`
    }
  </div></div>
  ${
    setup &&
    html`<${ConnectorSetup} key=${setup.id + (setup.preset ? ':preset' : '')} plugin=${setup} admin=${data?.admin} onClose=${() => setSetup(null)} onDone=${() => {
      setSetup(null);
      load();
    }} />`
  }
  ${
    sources &&
    html`<${ConnectorSources} inst=${sources} onClose=${() => setSources(null)} onSaved=${() => {
      setSources(null);
      load();
    }} />`
  }
  ${paperless && html`<${PaperlessImport} inst=${paperless} onClose=${() => setPaperless(null)} />`}</${Fragment}>`;
}
