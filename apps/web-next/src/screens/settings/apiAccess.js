// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Personal access tokens and MCP. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { errorText } from '../../i18n.js';
import { fmtDate } from '../../lib/format.js';
import { Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';

export function ApiAccess() {
  const { A } = useApp();
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null);
  const [created, setCreated] = useState(null);
  const load = () =>
    api('/access-tokens')
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  useEffect(() => {
    load();
  }, []);
  const mcpUrl = location.origin + '/api/v1/mcp';
  const { copy } = A;
  async function create(e) {
    e.preventDefault();
    try {
      const r = await api('/access-tokens', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          scope: form.scope,
          ...(form.days ? { expiresInDays: Number(form.days) } : {}),
        },
      });
      setCreated(r);
      setForm(null);
      load();
    } catch (err) {
      A.toast(errorText(err, 'Nicht angelegt: ' + err.message));
    }
  }
  async function revoke(tk) {
    try {
      await api('/access-tokens/' + tk.id, { method: 'DELETE' });
      A.toast(`„${tk.name}“ widerrufen.`);
      load();
    } catch (err) {
      A.toast('Nicht widerrufen: ' + err.message);
    }
  }
  const claudeCmd = (tok) =>
    `claude mcp add --transport http docuvate ${mcpUrl} --header "Authorization: Bearer ${tok}"`;
  const jsonCfg = (tok) =>
    JSON.stringify(
      {
        mcpServers: {
          docuvate: { type: 'http', url: mcpUrl, headers: { Authorization: 'Bearer ' + tok } },
        },
      },
      null,
      2
    );
  return html`<${Fragment}>
    <p class="muted" style=${{ marginTop: 0 }}>Mit einem Zugriffsschlüssel können KI-Assistenten (über MCP) und eigene Programme (über die REST-API) auf Ihre Dokumente und Daten zugreifen, mit Ihren Rechten. Lese-Schlüssel können nichts verändern.</p>
    <div class="field-copy"><label for="mcp-url">MCP-Adresse</label><div><input id="mcp-url" class="input num" readonly value=${mcpUrl} onFocus=${(e) => e.target.select()} /><button class="btn sm" onClick=${() => copy(mcpUrl, 'Adresse')}><${Icon} n="copy" s=${13} />Kopieren</button></div></div>
    ${
      created
        ? html`<div class="reason" style=${{ margin: 'var(--dv-space-sm) 0', alignItems: 'start' }}><${Icon} n="key-round" /><div style=${{ flex: 1, minWidth: 0 }}>
        <b>Schlüssel „${created.item.name}“</b> – nur jetzt sichtbar. Bewahren Sie ihn wie ein Passwort auf.
        <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', margin: 'var(--dv-space-xs) 0' }}><input class="input num" readonly value=${created.token} aria-label="Zugriffsschlüssel" onFocus=${(e) => e.target.select()} /><button class="btn sm" onClick=${() => copy(created.token, 'Schlüssel')}>Kopieren</button></div>
        <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Claude Code:</div>
        <pre class="code">${claudeCmd(created.token)}</pre>
        <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Andere MCP-Clients (JSON):</div>
        <pre class="code">${jsonCfg(created.token)}</pre></div>
      <button class="icon-btn" aria-label="Schließen" onClick=${() => setCreated(null)}><${Icon} n="x" /></button></div>`
        : null
    }
    <div class="section-t" style=${{ display: 'flex', alignItems: 'center' }}>Zugriffsschlüssel${form ? null : html`<button class="btn sm" style=${{ marginLeft: 'auto' }} onClick=${() => setForm({ name: '', scope: 'read', days: '90' })}><${Icon} n="plus" s=${14} />Schlüssel anlegen</button>`}</div>
    ${
      form
        ? html`<form class="panel" style=${{ padding: 'var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-xs)', marginBottom: 'var(--dv-space-sm)' }} onSubmit=${create}>
      <div class="form-row"><label for="tk-name">Name</label><input id="tk-name" class="input" required maxLength="80" placeholder="z. B. Claude auf dem Laptop" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div class="form-row"><label>Rechte</label><div class="seg" role="group" aria-label="Rechte">${[
        ['read', 'Nur lesen'],
        ['write', 'Lesen und ändern'],
      ].map(
        ([k, l]) =>
          html`<button type="button" key=${k} class=${form.scope === k ? 'on' : ''} onClick=${() => setForm({ ...form, scope: k })}>${l}</button>`
      )}</div></div>
      <div class="form-row"><label for="tk-days">Gültig</label><select id="tk-days" class="input" value=${form.days} onChange=${(e) => setForm({ ...form, days: e.target.value })}><option value="30">30 Tage</option><option value="90">90 Tage</option><option value="365">1 Jahr</option><option value="">Unbegrenzt</option></select></div>
      ${form.scope === 'write' ? html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Mit diesem Schlüssel kann ein Assistent Dokumente hochladen, Labels vergeben und Werte bestätigen. Löschen kann er nichts.</p>` : null}
      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}><button class="btn primary">Anlegen</button><button type="button" class="btn" onClick=${() => setForm(null)}>Abbrechen</button></div></form>`
        : null
    }
    ${
      items === null
        ? html`<p class="muted">Wird geladen …</p>`
        : !items.length
          ? html`<p class="muted">Noch kein Schlüssel.</p>`
          : items.map(
              (tk) =>
                html`<div key=${tk.id} class="srow">
                  <div>
                    <div class="n">
                      ${tk.name}
                      <span class=${'badge ' + (tk.scope === 'write' ? 'b-warn' : '')}
                        >${tk.scope === 'write' ? 'lesen und ändern' : 'nur lesen'}</span
                      >
                    </div>
                    <div class="d num">
                      ${tk.prefix}… · angelegt
                      ${fmtDate(tk.createdAt.slice(0, 10))}${tk.expiresAt ? ' · gültig bis ' + fmtDate(tk.expiresAt.slice(0, 10)) : ''}
                      ·
                      ${tk.lastUsedAt ? 'zuletzt benutzt ' + new Date(tk.lastUsedAt).toLocaleString('de-DE') : 'noch nicht benutzt'}
                    </div>
                  </div>
                  <button
                    class="btn sm danger"
                    onClick=${() => A.ask(`Schlüssel „${tk.name}“ widerrufen?`, 'Programme, die ihn benutzen, haben sofort keinen Zugriff mehr.', () => revoke(tk), 'Widerrufen')}
                  >
                    Widerrufen
                  </button>
                </div>`
            )
    }
  </${Fragment}>`;
}
