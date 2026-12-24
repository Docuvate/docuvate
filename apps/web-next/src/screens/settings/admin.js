// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Audit log and members. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { errorText } from '../../i18n.js';
import { Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';

/* Audit log (Administration): who changed what, denied attempts and sign-ins. */
const AUDIT_ACTIONS = [
  [/^auth\.sign-in$/, 'Angemeldet'],
  [/^access-token\.create$/, 'API-Token erstellt'],
  [/^access-token\.revoke$/, 'API-Token widerrufen'],
  [/^POST \/v1\/admin\/users$/, 'Person eingeladen'],
  [/\/role$/, 'Rolle geändert'],
  [/\/ban$/, 'Konto gesperrt'],
  [/\/unban$/, 'Konto entsperrt'],
  [/\/revoke-sessions$/, 'Alle Sitzungen beendet'],
  [/\/resend-invitation$/, 'Einladung erneut gesendet'],
  [/\/revoke-invitation$/, 'Einladung zurückgezogen'],
  [/\/feature-flags$/, 'Funktionen geändert'],
  [/password-policy$/, 'Passwortregeln geändert'],
  [/oidc-providers/, 'Anmeldeanbieter geändert'],
  [/marketplace\/submissions/, 'Marktplatz-Einreichung geprüft'],
  [/connectors\/oauth\/apps/, 'Google- oder Microsoft-Zugang geändert'],
  [/^automation\.create$/, 'Automation angelegt'],
  [/^automation\.update$/, 'Automation geändert'],
  [/^automation\.delete$/, 'Automation gelöscht'],
  [/^agent\.create$/, 'Agent verbunden'],
  [/^agent\.update$/, 'Agent geändert'],
  [/^agent\.delete$/, 'Agent entfernt'],
  [/ml-pipeline/, 'ML-Pipeline geändert'],
  [/model-arena/, 'Modell-Arena'],
  [/\/ml\//, 'Modellverwaltung'],
];

const auditLabel = (a) => (AUDIT_ACTIONS.find(([re]) => re.test(a)) || [null, a])[1];

const AUDIT_OUTCOME = {
  success: ['b-ok', 'Erfolgreich'],
  denied: ['b-err', 'Abgelehnt'],
  failed: ['b-warn', 'Fehlgeschlagen'],
};

export function AuditLog({ users }) {
  const { A } = useApp();
  const [items, setItems] = useState(null);
  const [next, setNext] = useState(null);
  const names = Object.fromEntries((users || []).map((u) => [u.id, u.name || u.email]));
  const load = (before) =>
    api('/admin/audit-events?limit=50' + (before ? '&before=' + encodeURIComponent(before) : ''))
      .then((r) => {
        setItems((prev) => (before ? [...(prev || []), ...r.items] : r.items));
        setNext(r.nextBefore);
      })
      .catch((e) => {
        setItems((prev) => prev || []);
        A.toast(e.message);
      });
  useEffect(() => {
    load(null);
  }, []);
  if (!items) return html`<p class="muted">Wird geladen …</p>`;
  if (!items.length)
    return html`<div class="empty"><h3>Noch keine Einträge</h3><p>Änderungen der Administration, API-Token und Anmeldungen erscheinen hier.</p></div>`;
  return html`<p class="muted" style=${{ marginTop: 0 }}>Änderungen der Administration, abgelehnte Zugriffe, API-Token und Anmeldungen. Einträge lassen sich nicht ändern.</p>
    <table class="gal-fields"><thead><tr><th>Zeit</th><th>Wer</th><th>Was</th><th>Ergebnis</th><th>Adresse</th></tr></thead><tbody>
    ${items.map((e) => {
      const [cls, label] = AUDIT_OUTCOME[e.outcome] || ['b-neutral', e.outcome];
      return html`<tr key=${e.id}>
      <td class="num" style=${{ whiteSpace: 'nowrap', paddingRight: 'var(--dv-space-sm)' }}>${new Date(e.occurredAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' })}</td>
      <td style=${{ paddingRight: 'var(--dv-space-sm)' }}>${e.actorId ? names[e.actorId] || e.actorId : '—'}${e.actorKind === 'token' ? html`<span class="muted"> · Token</span>` : null}</td>
      <td style=${{ paddingRight: 'var(--dv-space-sm)' }} title=${e.action}>${auditLabel(e.action)}${e.targetId ? html`<span class="muted"> · ${names[e.targetId] || e.targetId}</span>` : null}</td>
      <td><span class=${'badge ' + cls}>${label}</span></td>
      <td class="muted num">${e.clientAddress || '—'}</td></tr>`;
    })}
    </tbody></table>
    ${next ? html`<div style=${{ marginTop: 'var(--dv-space-sm)' }}><button class="btn" onClick=${() => load(next)}>Ältere laden</button></div>` : null}`;
}

export function Members({ users, reload }) {
  const { S, A } = useApp();
  const [form, setForm] = useState(null);
  const act = async (fn, ok) => {
    try {
      await fn();
      A.toast(ok);
      reload();
    } catch (e) {
      A.toast(errorText(e, 'Nicht möglich: ' + e.message));
    }
  };
  const invite = (e) => {
    e.preventDefault();
    act(
      () =>
        api('/admin/users', {
          method: 'POST',
          body: { email: form.email.trim(), name: form.name.trim(), role: form.role },
        }),
      `Einladung an ${form.email.trim()} gesendet.`
    ).then(() => setForm(null));
  };
  return html`<${Fragment}>
    <div class="srow"><div><div class="n">Mitglieder</div><div class="d">${users?.length ?? 0} Konten. Neue Personen kommen nur per Einladung dazu.</div></div><button class="btn sm" onClick=${() => setForm({ email: '', name: '', role: 'member' })}><${Icon} n="user-plus" s=${14} />Einladen</button></div>
    ${
      form
        ? html`<form class="srow" onSubmit=${invite}><div style=${{ display: 'grid', gap: 'var(--dv-space-xs)', flex: 1 }}><input class="input" type="email" required placeholder="E-Mail" aria-label="E-Mail" value=${form.email} onInput=${(e) => setForm({ ...form, email: e.target.value })} /><input class="input" required placeholder="Name" aria-label="Name" value=${form.name} onInput=${(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}><select class="input" aria-label="Rolle" value=${form.role} onChange=${(e) => setForm({ ...form, role: e.target.value })}><option value="member">Mitglied</option><option value="admin">Administration</option></select><button class="btn sm primary">Einladung senden</button><button type="button" class="btn sm" onClick=${() => setForm(null)}>Abbrechen</button></div></form>`
        : null
    }
    ${(users || []).map((u) => {
      const me = u.id === S.user?.id;
      const invited = u.accountStatus === 'invited';
      return html`<div key=${u.id} class="srow">
        <div>
          <div class="n">${u.name}${me ? ' (Sie)' : ''}</div>
          <div class="d">
            ${u.email}${invited ? ' · eingeladen' : u.lastLoginAt ? ' · zuletzt ' + new Date(u.lastLoginAt).toLocaleDateString('de-DE') : ''}${u.banned ? ' · gesperrt' : ''}
          </div>
        </div>
        <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}>
          <select
            class="input"
            style=${{ width: 150 }}
            aria-label=${'Rolle von ' + u.name}
            disabled=${me}
            value=${u.role}
            onChange=${(e) => act(() => api(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role: e.target.value } }), 'Rolle geändert.')}
          >
            <option value="member">Mitglied</option>
            <option value="admin">Administration</option>
          </select>
          ${
            invited
              ? html`<button
                    class="btn sm"
                    onClick=${() => act(() => api(`/admin/users/${u.id}/resend-invitation`, { method: 'POST' }), 'Einladung erneut gesendet.')}
                  >
                    Erneut senden</button
                  ><button
                    class="btn sm danger"
                    onClick=${() => A.ask(`Einladung an ${u.email} zurückziehen?`, 'Der Link in der E-Mail gilt dann nicht mehr.', () => act(() => api(`/admin/users/${u.id}/revoke-invitation`, { method: 'POST' }), 'Einladung zurückgezogen.'), 'Zurückziehen')}
                  >
                    Zurückziehen
                  </button>`
              : me
                ? null
                : u.banned
                  ? html`<button
                      class="btn sm"
                      onClick=${() => act(() => api(`/admin/users/${u.id}/unban`, { method: 'POST' }), 'Konto entsperrt.')}
                    >
                      Entsperren
                    </button>`
                  : html`<button
                        class="btn sm"
                        onClick=${() => act(() => api(`/admin/users/${u.id}/revoke-sessions`, { method: 'POST' }), 'Alle Sitzungen beendet.')}
                      >
                        Abmelden</button
                      ><button
                        class="btn sm danger"
                        onClick=${() => A.ask(`Konto von ${u.name} sperren?`, 'Die Person wird abgemeldet und kann sich nicht mehr anmelden. Ihre Daten bleiben, und Sie können das Konto wieder entsperren.', () => act(() => api(`/admin/users/${u.id}/ban`, { method: 'POST', body: {} }), 'Konto gesperrt.'), 'Sperren')}
                      >
                        Sperren
                      </button>`
          }
        </div>
      </div>`;
    })}
  </${Fragment}>`;
}
