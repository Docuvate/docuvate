// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Connector setup dialogs and SFTP inbox. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { Dialog } from '../../components/kit.js';
import { errorText, t } from '../../i18n.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { folderPath, folderTree } from '../../state/model.js';
import { pluginName } from './Connectors.js';

const OPTION_FIELDS = {
  security: [
    ['tls', 'connectors.plugins.imap.securityTls'],
    ['starttls', 'connectors.plugins.imap.securityStarttls'],
  ],
  after_import: [
    ['delete', 'connectors.plugins.sftpFetch.afterImportDelete'],
    ['move', 'connectors.plugins.sftpFetch.afterImportMove'],
  ],
};

const FIELD_LABEL = { target_folder_id: 'Zielordner', label_ids: 'Labels' };

/* Gmail: Google only accepts OAuth or an app password; the app password works without any server setup. */
export const GMAIL_PRESET = {
  title: 'Google Mail',
  description: 'Anhänge aus Gmail importieren, mit Ihrer Gmail-Adresse und einem App-Passwort.',
  hidden: { host: 'imap.gmail.com', port: '993', security: 'tls' },
  label: { username: 'Gmail-Adresse', password: 'App-Passwort', folder: 'Label (optional)' },
  placeholder: {
    username: 'name@gmail.com',
    password: 'xxxx xxxx xxxx xxxx',
    folder: 'leer: Posteingang',
  },
  type: { username: 'email' },
  name: (v) => 'Google Mail · ' + String(v.username || '').trim(),
};

const FIELD_HELP = {
  host_key_fingerprint:
    'Fingerabdruck (SHA-256) des Hostschlüssels. Holen Sie ihn vom Server und vergleichen Sie ihn mit dem, den Ihr Server anzeigt.',
  label_ids: 'Diese Labels erhalten importierte Dokumente.',
};

/* Google/Microsoft client credentials, entered by an administrator when the server has none (or to replace them). */
function OAuthAppForm({ plugin, onSaved }) {
  const { A } = useApp();
  const provider = plugin.id;
  const [v, setV] = useState({ clientId: '', clientSecret: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const oauth = plugin.auth.oauth;
  const steps =
    provider === 'gmail'
      ? [
          html`In der <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">Google Cloud Console</a> die Gmail API aktivieren und eine OAuth-Client-ID vom Typ „Webanwendung“ anlegen.`,
          'Die Weiterleitungs-URI unten als autorisierte Weiterleitungs-URI eintragen.',
          'Client-ID und Client-Secret hier einfügen.',
        ]
      : [
          html`In <a href="https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noreferrer">Microsoft Entra</a> eine App-Registrierung anlegen (Kontotypen: alle Organisationen und persönliche Konten).`,
          'Plattform „Web“ mit der Weiterleitungs-URI unten hinzufügen, Berechtigung Mail.Read und offline_access erteilen.',
          'Unter „Zertifikate und Geheimnisse“ ein Secret erstellen, dann Client-ID und Secret hier einfügen.',
        ];
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/connectors/oauth/apps/${provider}`, {
        method: 'PUT',
        body: { clientId: v.clientId.trim(), clientSecret: v.clientSecret.trim() },
      });
      A.toast('Zugangsdaten gespeichert.');
      onSaved();
    } catch (e2) {
      setError(errorText(e2, 'Nicht gespeichert: ' + e2.message));
    }
    setBusy(false);
  }
  async function remove() {
    try {
      await api(`/connectors/oauth/apps/${provider}`, { method: 'DELETE' });
      A.toast('Zugangsdaten entfernt.');
      onSaved();
    } catch (e2) {
      A.toast('Nicht entfernt: ' + e2.message);
    }
  }
  return html`<form onSubmit=${save} class="cs-form" style=${{ display: 'grid', gap: 'var(--dv-space-xs)' }}>
    <div class="reason">
      <${Icon} n="shield" /><span
        >Einmalig für diesen Server, als Administration. Danach melden sich alle Nutzer nur noch mit
        ihrem ${provider === 'gmail' ? 'Google' : 'Microsoft'}-Konto an.</span
      >
    </div>
    <ol class="steps">
      ${steps.map((x, i) => html`<li key=${i}>${x}</li>`)}
    </ol>
    <div class="field-copy">
      <label for="oa-uri">Weiterleitungs-URI</label>
      <div>
        <input
          id="oa-uri"
          class="input num"
          readonly
          value=${oauth.redirectUri || ''}
          onFocus=${(e) => e.target.select()}
        /><button
          type="button"
          class="btn sm"
          onClick=${() => A.copy(oauth.redirectUri || '', 'Adresse')}
        >
          <${Icon} n="copy" s=${13} />Kopieren
        </button>
      </div>
    </div>
    <div class="form-row">
      <label for="oa-id">Client-ID *</label
      ><input
        id="oa-id"
        class="input"
        required
        autocomplete="off"
        value=${v.clientId}
        onInput=${(e) => setV({ ...v, clientId: e.target.value })}
      />
    </div>
    <div class="form-row">
      <label for="oa-secret">Client-Secret *</label
      ><input
        id="oa-secret"
        class="input"
        type="password"
        required
        autocomplete="new-password"
        value=${v.clientSecret}
        onInput=${(e) => setV({ ...v, clientSecret: e.target.value })}
      />
    </div>
    ${error && html`<p class="error-t" role="alert">${error}</p>`}
    <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
      <button class="btn primary" disabled=${busy}>Speichern</button
      >${oauth.source === 'app' ? html`<button type="button" class="btn danger" onClick=${() => A.ask('Zugangsdaten entfernen?', 'Niemand auf diesem Server kann sich danach noch über diesen Anbieter verbinden.', remove, 'Entfernen')}>Entfernen</button>` : null}
    </div>
  </form>`;
}

export function ConnectorSetup({ plugin: initial, admin, onDone, onClose }) {
  const { S, A } = useApp();
  const [plugin, setPlugin] = useState(initial);
  const [editApp, setEditApp] = useState(false);
  const preset = plugin.preset ?? null;
  const reloadPlugin = () =>
    api('/connectors/plugins/' + plugin.id)
      .then((p) => {
        setPlugin(p);
        setEditApp(false);
      })
      .catch((e) => A.toast(e.message));
  const fields = (plugin.auth?.fields ?? []).filter((f) => !(preset && f.key in preset.hidden));
  const title = preset?.title ?? pluginName(plugin);
  const [name, setName] = useState(pluginName(plugin));
  const [vals, setVals] = useState(() => ({
    ...Object.fromEntries(
      fields.map((f) => [
        f.key,
        !preset && f.placeholderKey && f.type !== 'password' && f.required
          ? (t(f.placeholderKey) ?? '')
          : '',
      ])
    ),
    ...(preset?.hidden ?? {}),
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const oauth = plugin.auth?.strategy === 'oauth2';
  const set = (k, v) => setVals((x) => ({ ...x, [k]: v }));
  async function probe() {
    setBusy(true);
    setError(null);
    try {
      const r = await api('/connectors/plugins/sftp_fetch/probe-host-key', {
        method: 'POST',
        body: { host: vals.host, port: Number(vals.port || 22), username: vals.username },
      });
      set('host_key_fingerprint', r.hostKeyFingerprintSha256);
    } catch (e) {
      setError(errorText(e, 'Der Server antwortet nicht oder ist nicht erlaubt.'));
    }
    setBusy(false);
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (oauth) {
        const r = await api(`/connectors/oauth/${plugin.id}/start`, {
          method: 'POST',
          body: {
            displayName: name,
            accountHint: vals.account_hint || undefined,
            settings: Object.fromEntries(
              ['folder', 'import_since', 'target_folder_id', 'label_ids']
                .map((k) => [k, vals[k]])
                .filter(([, v]) => String(v || '').trim())
            ),
          },
        });
        location.assign(r.authorizationUrl);
        return;
      }
      const credentials = Object.fromEntries(
        Object.entries(vals).filter(([, v]) => String(v).trim() !== '')
      );
      await api('/connectors/installations', {
        method: 'POST',
        body: {
          pluginId: plugin.id,
          displayName: preset ? preset.name(vals) : name.trim() || pluginName(plugin),
          credentials,
        },
      });
      A.toast(`${title} verbunden.`);
      onDone();
    } catch (e2) {
      setError(errorText(e2, 'Verbindung fehlgeschlagen: ' + e2.message));
    }
    setBusy(false);
  }
  const notConfigured = oauth && plugin.auth.oauth && !plugin.auth.oauth.configured;
  const fieldLabel = (f) => preset?.label[f.key] ?? FIELD_LABEL[f.key] ?? t(f.labelKey) ?? f.key;
  const fieldPlaceholder = (f) =>
    preset?.placeholder[f.key] ?? (f.placeholderKey ? (t(f.placeholderKey) ?? '') : '');
  return html`<${Dialog} drawer title=${title + ' einrichten'} onClose=${onClose}>
    <form class="cs-form" onSubmit=${submit}>
      <p class="muted" style=${{ marginTop: 0 }}>${preset?.description ?? t(plugin.descriptionKey)}</p>
      ${
        preset
          ? html`<div class="reason" style=${{ marginBottom: 'var(--dv-space-sm)' }}>
              <${Icon} n="key-round" /><span
                >Google erlaubt fremden Programmen kein normales Passwort mehr. Schalten Sie die${' '}
                <a
                  href="https://myaccount.google.com/signinoptions/twosv"
                  target="_blank"
                  rel="noreferrer"
                  >Bestätigung in zwei Schritten</a
                >
                ein und erstellen Sie unter
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer"
                  >App-Passwörter</a
                >
                eines für Docuvate. Es hat 16 Zeichen.</span
              >
            </div>`
          : null
      }
      ${
        notConfigured
          ? admin
            ? html`<${OAuthAppForm} plugin=${plugin} onSaved=${reloadPlugin} />`
            : html`<div class="reason"><${Icon} n="info" /><span>Diese Anmeldung ist auf diesem Server noch nicht freigeschaltet. Bitten Sie die Administration, die Zugangsdaten von ${plugin.id === 'gmail' ? 'Google' : 'Microsoft'} unter Konnektoren zu hinterlegen.${plugin.id === 'outlook' ? ' Microsoft lässt fremde Programme seit September 2024 nur noch über diese Anmeldung zu, nicht mit Passwort.' : ''}</span></div>`
          : oauth && editApp
            ? html`<${OAuthAppForm} plugin=${plugin} onSaved=${reloadPlugin} />`
            : html`${preset ? null : html`<div class="form-row"><label for="cs-name">Name</label><input id="cs-name" class="input" required value=${name} onInput=${(e) => setName(e.target.value)} /></div>`}
                ${fields.map(
                  (f) =>
                    html`<div key=${f.key} class="form-row" style=${{ alignItems: 'start' }}>
                      <label for=${'cs-' + f.key}>${fieldLabel(f)}${f.required ? ' *' : ''}</label>
                      <div>
                        ${
                          f.key === 'target_folder_id'
                            ? html`<select
                                id=${'cs-' + f.key}
                                class="input"
                                value=${vals[f.key] || 'all'}
                                onChange=${(e) => set(f.key, e.target.value === 'all' ? '' : e.target.value)}
                              >
                                <option value="all">Kein Ordner</option>
                                ${folderTree(S).map((x) => html`<option key=${x.id} value=${x.id}>${folderPath(S, x.id)}</option>`)}
                              </select>`
                            : f.key === 'label_ids'
                              ? html`<div style=${{ display: 'flex', flexWrap: 'wrap', gap: 'var(--dv-space-xs)' }}>
                                  ${S.tags
                                    .filter((x) => !x.isInbox)
                                    .map((x) => {
                                      const on = String(vals[f.key] || '')
                                        .split(',')
                                        .includes(x.id);
                                      return html`<button
                                        type="button"
                                        key=${x.id}
                                        class=${'chip' + (on ? ' on' : '')}
                                        aria-pressed=${on}
                                        onClick=${() => {
                                          const ids = String(vals[f.key] || '')
                                            .split(',')
                                            .filter(Boolean);
                                          set(
                                            f.key,
                                            (on
                                              ? ids.filter((i) => i !== x.id)
                                              : [...ids, x.id]
                                            ).join(',')
                                          );
                                        }}
                                      >
                                        ${x.name}
                                      </button>`;
                                    })}
                                </div>`
                              : OPTION_FIELDS[f.key]
                                ? html`<select
                                    id=${'cs-' + f.key}
                                    class="input"
                                    value=${vals[f.key]}
                                    onChange=${(e) => {
                                      set(f.key, e.target.value);
                                      if (
                                        f.key === 'security' &&
                                        ['993', '143', ''].includes(String(vals.port || ''))
                                      )
                                        set('port', e.target.value === 'tls' ? '993' : '143');
                                    }}
                                  >
                                    ${OPTION_FIELDS[f.key].map(([v, k]) => html`<option key=${v} value=${v}>${t(k)}</option>`)}
                                  </select>`
                                : f.key === 'private_key'
                                  ? html`<textarea
                                      id=${'cs-' + f.key}
                                      class="input"
                                      rows="3"
                                      autocomplete="off"
                                      spellcheck="false"
                                      value=${vals[f.key]}
                                      onInput=${(e) => set(f.key, e.target.value)}
                                    ></textarea>`
                                  : html`<input
                                      id=${'cs-' + f.key}
                                      class="input"
                                      type=${f.type === 'password' ? 'password' : (preset?.type[f.key] ?? f.type) === 'email' ? 'email' : 'text'}
                                      autocomplete=${f.secret ? 'new-password' : 'off'}
                                      required=${f.required && !(f.key === 'host_key_fingerprint')}
                                      placeholder=${fieldPlaceholder(f)}
                                      value=${vals[f.key]}
                                      onInput=${(e) => set(f.key, e.target.value)}
                                    />`
                        }
                        ${f.key === 'host_key_fingerprint' ? html`<button type="button" class="btn sm" style=${{ marginTop: 'var(--dv-space-xs)' }} disabled=${busy || !vals.host || !vals.username} onClick=${probe}>Fingerabdruck vom Server holen</button>` : null}
                        ${!preset && (FIELD_HELP[f.key] || f.helpKey) ? html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', marginTop: 'var(--dv-space-2xs)' }}>${FIELD_HELP[f.key] ?? t(f.helpKey)}</div>` : null}
                      </div>
                    </div>`
                )}
                ${error && html`<p class="error-t" role="alert">${error}</p>`}
                <button
                  class="btn primary"
                  disabled=${busy || (plugin.id === 'sftp_fetch' && !vals.host_key_fingerprint)}
                >
                  ${oauth ? 'Anmelden und verbinden' : busy ? 'Wird geprüft …' : 'Verbinden'}
                </button>
                ${oauth && admin ? html`<button type="button" class="btn ghost sm" onClick=${() => setEditApp(true)}>Client-Zugangsdaten ändern</button>` : null}
                ${preset && plugin.oauthAlternative?.auth?.oauth?.configured ? html`<button type="button" class="btn ghost sm" onClick=${() => setPlugin(plugin.oauthAlternative)}>Stattdessen mit Google anmelden</button>` : null}
                ${plugin.category === 'mail' || ['gmail', 'outlook', 'imap'].includes(plugin.id) ? html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Docuvate liest nur neue Mails ab dem Verbindungsdatum und nur deren Anhänge. Nachrichten werden nie verändert oder gelöscht. Sie können beliebig viele Postfächer verbinden.</p>` : null}
                ${plugin.id === 'sftp_fetch' ? html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Docuvate verbindet sich nur mit öffentlich erreichbaren Servern und prüft den Fingerabdruck bei jeder Verbindung.</p>` : null}`
      }
    </form></${Dialog}>`;
}

export function SftpInbox() {
  const { S, A } = useApp();
  const [server, setServer] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [form, setForm] = useState(null);
  const [created, setCreated] = useState(null);
  const [events, setEvents] = useState({});
  const load = () => {
    api('/sftp-ingress/server')
      .then(setServer)
      .catch(() => setServer({}));
    api('/sftp-ingress/accounts')
      .then((r) => setAccounts(r.items ?? r.accounts ?? []))
      .catch(() => setAccounts([]));
  };
  useEffect(load, []);
  const available = server && server.host && server.host !== 'localhost';
  async function create(e) {
    e.preventDefault();
    try {
      const r = await api('/sftp-ingress/accounts', {
        method: 'POST',
        body: {
          displayName: form.name.trim(),
          username: form.username.trim() || undefined,
          folderId: form.folder !== 'all' ? form.folder : null,
          labelIds: form.labels,
        },
      });
      setCreated(r);
      setForm(null);
      load();
    } catch (err) {
      A.toast(errorText(err, 'Zugang nicht angelegt: ' + err.message));
    }
  }
  async function revoke(a) {
    try {
      await api(`/sftp-ingress/accounts/${a.id}`, { method: 'DELETE' });
      A.toast(`Zugang „${a.displayName}“ gesperrt.`);
      load();
    } catch (err) {
      A.toast('Nicht gesperrt: ' + err.message);
    }
  }
  const showEvents = async (a) => {
    if (events[a.id]) {
      setEvents({ ...events, [a.id]: null });
      return;
    }
    const r = await api(`/sftp-ingress/accounts/${a.id}/events?limit=20`).catch(() => ({
      events: [],
    }));
    setEvents({ ...events, [a.id]: r.events ?? [] });
  };
  return html`<${Fragment}>
    <div class="section-t">${t('sftpIngress.title') ?? 'Scanner-Eingang (SFTP)'}</div>
    ${
      !server
        ? html`<p class="muted">Wird geladen …</p>`
        : !available
          ? html`<p class="muted" style=${{ marginBottom: 'var(--dv-space-md)' }}>Der Scanner-Eingang ist auf diesem Server noch nicht freigeschaltet. Scanner können bis dahin über einen eigenen SFTP-Server angebunden werden („SFTP-Server abholen“).</p>`
          : html`<section class="panel" style=${{ marginBottom: 'var(--dv-space-md)' }}>
              <div class="srow" style=${{ padding: 'var(--dv-space-sm)' }}>
                <div>
                  <div class="n">Server</div>
                  <div class="d num">
                    ${server.host}:${server.port}${server.hostKeyFingerprintSha256 ? ' · ' + server.hostKeyFingerprintSha256 : ''}
                  </div>
                </div>
                <button
                  class="btn sm"
                  onClick=${() => setForm({ name: '', username: '', folder: 'all', labels: [] })}
                >
                  <${Icon} n="plus" s=${14} />Zugang anlegen
                </button>
              </div>
              ${
                created
                  ? html`<div class="reason" style=${{ margin: 'var(--dv-space-sm)' }}>
                      <${Icon} n="key-round" /><span
                        >Zugang „${created.account.displayName}“: Benutzer
                        <b class="num">${created.account.username}</b
                        >${created.passwordPlain ? html`, Passwort <b class="num">${created.passwordPlain}</b> <button class="btn sm" onClick=${() => A.copy(created.passwordPlain, 'Passwort')}>Kopieren</button>` : null}.
                        Das Passwort wird nur jetzt angezeigt.</span
                      ><button
                        class="icon-btn"
                        aria-label="Schließen"
                        onClick=${() => setCreated(null)}
                      >
                        <${Icon} n="x" />
                      </button>
                    </div>`
                  : null
              }
              ${
                form
                  ? html`<form
                      style=${{ padding: 'var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-xs)', borderTop: 'var(--dv-border-width-hairline) solid var(--dv-color-border-subtle)' }}
                      onSubmit=${create}
                    >
                      <div class="form-row">
                        <label for="si-name">Name</label
                        ><input
                          id="si-name"
                          class="input"
                          required
                          placeholder="z. B. Drucker Büro"
                          value=${form.name}
                          onInput=${(e) => setForm({ ...form, name: e.target.value })}
                        />
                      </div>
                      <div class="form-row">
                        <label for="si-user">Benutzername</label
                        ><input
                          id="si-user"
                          class="input"
                          pattern="[a-z0-9][a-z0-9._-]{2,53}"
                          placeholder="optional, sonst automatisch"
                          value=${form.username}
                          onInput=${(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
                        />
                      </div>
                      <div class="form-row">
                        <label for="si-folder">Ordner</label
                        ><select
                          id="si-folder"
                          class="input"
                          value=${form.folder}
                          onChange=${(e) => setForm({ ...form, folder: e.target.value })}
                        >
                          <option value="all">Kein Ordner</option>
                          ${folderTree(S).map((f) => html`<option key=${f.id} value=${f.id}>${folderPath(S, f.id)}</option>`)}
                        </select>
                      </div>
                      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
                        <button class="btn primary">Anlegen</button
                        ><button type="button" class="btn" onClick=${() => setForm(null)}>
                          Abbrechen
                        </button>
                      </div>
                    </form>`
                  : null
              }
              ${(accounts || []).map(
                (a) =>
                  html`<div key=${a.id} style=${{ borderTop: 'var(--dv-border-width-hairline) solid var(--dv-color-border-subtle)' }}>
                    <div class="conn">
                      <div class="ic"><${Icon} n="scan" /></div>
                      <div>
                        <div style=${{ fontWeight: 'var(--dv-font-weight-semibold)' }}>${a.displayName}</div>
                        <div class="muted num" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                          ${a.username}${a.hasSshPublicKey ? ' · SSH-Schlüssel' : ''}
                        </div>
                      </div>
                      <span style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}
                        ><button class="btn sm" onClick=${() => showEvents(a)}>Verlauf</button
                        ><button
                          class="btn sm danger"
                          onClick=${() => A.ask(`Zugang „${a.displayName}“ sperren?`, 'Der Scanner kann danach nichts mehr senden. Importierte Dokumente bleiben.', () => revoke(a), 'Sperren')}
                        >
                          Sperren
                        </button></span
                      >
                    </div>
                    ${events[a.id] ? html`<div style=${{ padding: '0 var(--dv-space-sm) var(--dv-space-xs) calc(var(--dv-space-2xl) + var(--dv-space-2xs))', fontSize: 'var(--dv-font-size-xs)' }}>${events[a.id].length ? events[a.id].map((ev) => html`<div key=${ev.id} class="muted">${new Date(ev.createdAt).toLocaleString('de-DE')} · ${ev.filename} · ${ev.status === 'processed' ? html`<a href=${BASE + 'doc/' + ev.documentId}>importiert</a>` : errorText(ev.reasonKey, 'abgelehnt')}</div>`) : html`<span class="muted">Noch keine Dateien empfangen.</span>`}</div>` : null}
                  </div>`
              )}
              ${accounts && !accounts.length && !form ? html`<p class="muted" style=${{ padding: '0 var(--dv-space-sm) var(--dv-space-sm)' }}>Noch kein Zugang. Jeder Scanner bekommt einen eigenen.</p>` : null}
            </section>`
    }
  </${Fragment}>`;
}
