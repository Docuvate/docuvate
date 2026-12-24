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

/** A connector that does both stands in both parts. */
const SIDES = [
  ['source', 'Eingang', 'Von hier holt Docuvate neue Dokumente ab.'],
  ['sink', 'Ausgang', 'Hierhin gibt Docuvate Dokumente und Daten weiter.'],
];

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
  const connection = (c, side) =>
    html`<div key=${c.id} class="conn">
                            <div class="ic"><${Icon} n=${PLUGIN_ICON[c.pluginId] ?? 'plug'} /></div>
                            <div style=${{ flex: 1 }}>
                              ${
                                edit === side + c.id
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
                                  : html`<div style=${{ fontWeight: 'var(--dv-font-weight-semibold)' }}>${c.displayName}</div>`
                              }
                              <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                                ${plugin(c.pluginId) ? pluginName(plugin(c.pluginId)) : c.pluginId}${c.enabled === false ? ' · pausiert' : ''}
                                · seit
                                ${fmtDate(c.createdAt.slice(0, 10))}${c.sync?.lastRunAt ? ' · zuletzt abgerufen ' + fmtDate(c.sync.lastRunAt.slice(0, 10)) : ''}
                              </div>
                              ${c.sync?.lastErrorKey ? html`<div class="error-t" role="status" style=${{ fontSize: 'var(--dv-font-size-xs)', marginTop: 'var(--dv-space-3xs)' }}>${t(c.sync.lastErrorKey) || c.sync.lastErrorKey}</div>` : null}
                            </div>
                            <span style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}
                              >${SCOPE_PLUGINS.includes(c.pluginId) ? html`<button class="btn sm" onClick=${() => setSources(c)}>Quellen</button>` : null}${c.pluginId === 'paperless' ? html`<button class="btn sm" onClick=${() => setPaperless(c)}>Import</button>` : null}<button
                                class="btn sm"
                                onClick=${() => setEdit(side + c.id)}
                              >
                                Umbenennen</button
                              ><button
                                class="btn sm danger"
                                onClick=${() => A.ask(`„${c.displayName}“ trennen?`, 'Docuvate holt dort nichts mehr ab und gibt nichts mehr weiter. Importierte Dokumente bleiben.', () => remove(c), 'Trennen')}
                              >
                                Trennen
                              </button></span
                            >
                          </div>`;
  const available = (k) =>
    html`<div key=${k.id} class="item">
                      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}>
                        <${Icon} n=${PLUGIN_ICON[k.id] ?? 'plug'} /><b>${pluginName(k)}</b
                        >${k.capabilities.length > 1 ? html`<span class="muted" style=${{ marginLeft: 'auto', fontSize: 'var(--dv-font-size-xs)' }}>Eingang und Ausgang</span>` : null}
                      </div>
                      <div class="t2" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${t(k.descriptionKey)}</div>
                      <button
                        class="btn sm"
                        style=${{ justifySelf: 'start' }}
                        onClick=${() => (k.id === 'gmail' ? Promise.all([api('/connectors/plugins/imap'), api('/connectors/plugins/gmail')]).then(([imap, gmail]) => ({ ...imap, preset: GMAIL_PRESET, oauthAlternative: gmail })) : api('/connectors/plugins/' + k.id)).then((p) => setSetup(p)).catch((e) => A.toast(e.message))}
                      >
                        ${data.installs.some((c) => c.pluginId === k.id) && ['gmail', 'outlook', 'imap'].includes(k.id) ? 'Weiteres Konto verbinden' : 'Einrichten'}
                      </button>
                    </div>`;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Konnektoren' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Konnektoren</h1><p>Woher Dokumente kommen und wohin veröffentlichte Daten gehen.</p></div></div>
    ${
      !data
        ? html`<p class="muted">Wird geladen …</p>`
        : data.error
          ? html`<div class="reason">
              <${Icon} n="triangle-alert" c="var(--dv-color-error-text)" /><span
                >Konnektoren konnten nicht geladen werden: ${data.error}</span
              >
            </div>`
          : SIDES.map(([side, title, text]) => {
              const plugins = data.plugins.filter((k) => k.capabilities.includes(side));
              const installs = data.installs.filter((c) =>
                plugins.some((k) => k.id === c.pluginId)
              );
              return html`<section key=${side} class="cpart">
                <h2>${title}</h2>
                <p class="muted">${text}</p>
                ${installs.length ? html`<div class="section-t">Meine Verbindungen</div><section class="panel">${installs.map((c) => connection(c, side))}</section>` : null}
                ${side === 'source' ? html`<${SftpInbox} />` : null}
                <div class="section-t">Verfügbar</div>
                <div class="cat">${plugins.map(available)}</div>
              </section>`;
            })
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
