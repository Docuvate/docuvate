// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Personal access tokens and MCP. */
import { Fragment, useEffect, useState } from 'react';

import { CodeBlock } from '../../components/codeBlock.js';
import { DateField } from '../../components/dateField.js';
import { Badge, Btn, IconBtn, Seg } from '../../components/kit.js';
import { Note } from '../../components/parts.js';
import { Select } from '../../components/select.js';
import { api } from '../../api/client.js';
import { errorText } from '../../i18n.js';
import { fmtDate } from '../../lib/format.js';
import { html } from '../../lib/html.js';
import { SPANS, endOf, lastDay } from '../../lib/validity.js';
import { addDays, showDate, today } from '../../lib/values.js';
import { useApp } from '../../state/context.js';
import { can } from '../../state/model.js';

export function ApiAccess() {
  const { S, A } = useApp();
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
  const last = form && lastDay(form, today());
  async function create(e) {
    e.preventDefault();
    if (last === null) return;
    try {
      const r = await api('/access-tokens', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          scope: form.scope,
          ...(last ? { expiresAt: endOf(last) } : {}),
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
    <section class="panel mcp"><div class="field-copy"><label for="mcp-url">MCP-Adresse</label><p class="muted">Diese Adresse tragen Sie in Claude oder einem anderen KI-Assistenten ein.</p><div><input id="mcp-url" class="input num" readonly value=${mcpUrl} onFocus=${(e) => e.target.select()} /><${Btn} kind="primary" icon="copy" onClick=${() => copy(mcpUrl, 'Adresse')}>Kopieren</${Btn}></div></div></section>
    ${
      created
        ? html`<${Note} tone="warn" icon="key-round" style=${{ alignItems: 'start' }} acts=${html`<${IconBtn} n="x" label="Schließen" onClick=${() => setCreated(null)} />`}>
        <b>Schlüssel „${created.item.name}“</b> – nur jetzt sichtbar. Bewahren Sie ihn wie ein Passwort auf.
        <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', margin: 'var(--dv-space-xs) 0' }}><input class="input num" readonly value=${created.token} aria-label="Zugriffsschlüssel" onFocus=${(e) => e.target.select()} /><${Btn} kind="sm" onClick=${() => copy(created.token, 'Schlüssel')}>Kopieren</${Btn}></div>
        <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 'var(--dv-space-xs) 0 var(--dv-space-3xs)' }}>Claude Code:</div>
        <${CodeBlock} code=${claudeCmd(created.token)} command />
        <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 'var(--dv-space-xs) 0 var(--dv-space-3xs)' }}>Andere MCP-Clients (JSON):</div>
        <${CodeBlock} code=${jsonCfg(created.token)} name="JSON" /></${Note}>`
        : null
    }
    <div class="section-t" style=${{ display: 'flex', alignItems: 'center' }}>Zugriffsschlüssel${form || !can(S, 'keys.create') ? null : html`<${Btn} kind="sm" icon="plus" style=${{ marginLeft: 'auto' }} onClick=${() => setForm({ name: '', scope: 'read', days: '90', date: addDays(today(), 90) })}>Schlüssel anlegen</${Btn}>`}</div>
    ${
      form
        ? html`<form class="panel" style=${{ padding: 'var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-xs)', marginBottom: 'var(--dv-space-sm)' }} onSubmit=${create}>
      <div class="form-row"><label for="tk-name">Name</label><input id="tk-name" class="input" required maxLength="80" placeholder="z. B. Claude auf dem Laptop" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div class="form-row"><label>Rechte</label><${Seg} label="Rechte" value=${form.scope} set=${(scope) => setForm({ ...form, scope })} items=${[
        ['read', 'Nur lesen'],
        ['write', 'Lesen und ändern'],
      ]} /></div>
      <div class="form-row valid"><label>Gültig</label><div><${Select} aria-label="Gültig" value=${form.days} set=${(days) => setForm({ ...form, days, date: last || form.date })} options=${SPANS} />
        ${form.days === 'date' && html`<${DateField} label="Letzter Tag" value=${form.date} set=${(date) => setForm({ ...form, date })} error=${last === null && form.date !== null ? 'Bitte ein Datum ab morgen wählen.' : null} required />`}
        <span class="muted" role="status">${last ? `Der Schlüssel gilt bis einschließlich ${showDate(last)}.` : last === '' ? 'Der Schlüssel gilt, bis Sie ihn widerrufen.' : ''}</span></div></div>
      ${form.scope === 'write' ? html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Mit diesem Schlüssel kann ein Assistent Dokumente hochladen, Labels vergeben und Werte bestätigen. Löschen kann er nichts.</p>` : null}
      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}><${Btn} kind="primary" type="submit">Anlegen</${Btn}><${Btn} onClick=${() => setForm(null)}>Abbrechen</${Btn}></div></form>`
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
                      <${Badge} tone=${tk.scope === 'write' ? 'warn' : ''}>${tk.scope === 'write' ? 'lesen und ändern' : 'nur lesen'}</${Badge}>
                    </div>
                    <div class="d num">
                      ${tk.prefix}… · angelegt
                      ${fmtDate(tk.createdAt.slice(0, 10))}${tk.expiresAt ? ' · gültig bis ' + new Date(tk.expiresAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''}
                      ·
                      ${tk.lastUsedAt ? 'zuletzt benutzt ' + new Date(tk.lastUsedAt).toLocaleString('de-DE') : 'noch nicht benutzt'}
                    </div>
                  </div>
                  ${
                    can(S, 'keys.delete')
                      ? html`<${Btn} kind="sm danger" onClick=${() => A.ask(`Schlüssel „${tk.name}“ widerrufen?`, 'Programme, die ihn benutzen, haben sofort keinen Zugriff mehr.', () => revoke(tk), 'Widerrufen')}>
                    Widerrufen
                  </${Btn}>`
                      : null
                  }
                </div>`
            )
    }
  </${Fragment}>`;
}
