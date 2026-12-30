// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Agents: programs of the person that work with Docuvate over MCP, each with its own key and rights. */
import { AGENT_LIMITS } from '@docuvate/contracts';
import { useEffect, useState } from 'react';

import { agentJobs } from '../api/actions.js';
import { Badge, Btn, Dialog, Empty, Field, Head, Menu, Page, Switch } from '../components/kit.js';
import { Note } from '../components/parts.js';
import { Select } from '../components/select.js';
import { NotFound } from '../components/ui.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { plural } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { can, folderPath, folderTree, isRead, within } from '../state/model.js';
import { taskPath } from './tasks.js';

const CRUMB = { t: 'Agenten', href: BASE + 'agents' };
const RIGHTS = [
  ['read', 'Nur lesen', 'Sucht und beantwortet Fragen. Ändert nichts.'],
  ['suggest', 'Vorschlagen', 'Liefert Ergebnisse, die Sie unter „Aufgaben“ freigeben.'],
  ['act', 'Selbst ablegen', 'Darf zusätzlich Dokumente verschieben und Labels vergeben.'],
];
const rightName = (r) => RIGHTS.find(([k]) => k === r)[1];
const address = () => location.origin + '/api/v1/mcp';

const Rights = ({ value, set }) =>
  html`<div class="rights" role="radiogroup" aria-label="Rechte">
    ${RIGHTS.map(
      ([k, l, d]) =>
        html`<label key=${k} class=${value === k ? 'on' : ''}
          ><input type="radio" name="rights" checked=${value === k} onChange=${() => set(k)} /><span
            ><b>${l}</b><small>${d}</small></span
          ></label
        >`
    )}
  </div>`;

const scopeValue = (a) =>
  a.scope === 'all' ? 'all' : `${a.scope}:${(a.scope === 'folder' ? a.folderId : a.labelId) ?? ''}`;
function scopePatch(v) {
  const [scope, id] = v.split(':');
  return {
    scope,
    folderId: scope === 'folder' ? id : null,
    labelId: scope === 'label' ? id : null,
  };
}
function Scope({ value, set }) {
  const { S } = useApp();
  const labels = S.tags.filter((t) => !t.isInbox);
  const lost = value.endsWith(':');
  return html`<${Select}
    aria-label="Zugriff auf"
    value=${value}
    set=${set}
    options=${[
      lost && [value, 'Nichts (Ziel wurde gelöscht)'],
      ['all', 'Alle Dokumente'],
      {
        group: 'Nur Ordner',
        options: folderTree(S).map((f) => ['folder:' + f.id, folderPath(S, f.id)]),
      },
      { group: 'Nur Label', options: labels.map((l) => ['label:' + l.id, l.name]) },
    ]}
  />`;
}

/** Name, rights and access first, then address and key, which is shown only once. */
function Connect({ onClose }) {
  const { S, A } = useApp();
  const [name, setName] = useState('');
  const [rights, setRights] = useState('suggest');
  const [scope, setScope] = useState('all');
  const [made, setMade] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const n = name.trim();
  const taken = S.agents.some(
    (a) => a.id !== made?.agent.id && a.name.toLowerCase() === n.toLowerCase()
  );
  const create = async () => {
    if (!n || taken || busy) return;
    setBusy(true);
    try {
      setMade(await A.createAgent(n, { rights, ...scopePatch(scope) }));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  const select = (e) => e.target.select();
  if (made)
    return html`<${Dialog} title=${`„${made.agent.name}“ verbinden`} onClose=${onClose} foot=${html`<${Btn} kind="primary" onClick=${() => {
      onClose();
      nav('agent/' + made.agent.id);
    }}>Fertig</${Btn}>`}><${Note} tone="warn" icon="key-round">Der Schlüssel wird nur jetzt angezeigt. Er gilt nur für diesen Agenten.</${Note}>
      <${Field} label="1. Adresse in Ihrem Agenten eintragen (MCP)"><input readOnly value=${address()} onFocus=${select} /></${Field}><${Field} label="2. Schlüssel eintragen"><input readOnly value=${made.token} onFocus=${select} /></${Field}>
      <div class="btns"><${Btn} icon="copy" onClick=${() => A.copy(address(), 'Adresse')}>Adresse kopieren</${Btn}><${Btn} icon="copy" onClick=${() => A.copy(made.token, 'Schlüssel')}>Schlüssel kopieren</${Btn}></div>
      <p class="soft">Ihr Agent holt sich Aufträge selbst ab (Werkzeug <b>list_orders</b>) und liefert das Ergebnis mit <b>submit_result</b>.</p></${Dialog}>`;
  return html`<${Dialog} title="Agent verbinden" onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="primary" disabled=${!n || taken || busy} onClick=${create}>Weiter</${Btn}>`}><form onSubmit=${(
    e
  ) => {
    e.preventDefault();
    create();
  }}><${Field} label="Name" hint="Zum Beispiel: Assistent auf dem Laptop" error=${taken ? 'Diesen Namen gibt es schon.' : error}><input value=${name} maxLength="60" onChange=${(
    e
  ) => {
    setName(e.target.value);
    setError(null);
  }} /></${Field}></form><div class="field"><span>Was darf er?</span><${Rights} value=${rights} set=${setRights} /></div><${Field} label="Zugriff auf" hint="Andere Dokumente sieht der Agent nicht."><${Scope} value=${scope} set=${setScope} /></${Field}></${Dialog}>`;
}

export function Agents() {
  const { S, A } = useApp();
  const [open, setOpen] = useState(false);
  const full = S.agents.length >= AGENT_LIMITS.perOwner;
  return html`<${Page} cls="mid" crumbs=${[{ t: 'Agenten' }]}><div data-tour="agents"><${Head} title="Agenten" text="Agenten übernehmen Arbeit, die mehrere Schritte braucht. Sie laufen auf Ihrem Rechner oder Server und arbeiten über MCP mit Docuvate.">${can(S, 'agents.create') ? html`<${Btn} kind="primary" icon="plus" disabled=${full} title=${full ? `Mehr als ${AGENT_LIMITS.perOwner} Agenten sind nicht möglich.` : ''} onClick=${() => setOpen(true)}>Agent verbinden</${Btn}>` : null}</${Head}></div>
    ${
      S.agents.length
        ? html`<div class="rows box0 tight">
            ${S.agents.map((a) => {
              const n = S.serverTasks.filter((t) => t.sourceId === a.id).length;
              return html`<div class="row" key=${a.id}>
                <${Icon} n="sparkles" s=${20} /><a href=${BASE + 'agent/' + a.id}
                  ><b>${a.name}</b
                  ><small
                    >${rightName(a.rights)} ·
                    ${a.lastUsedAt ? 'zuletzt aktiv am ' + new Date(a.lastUsedAt).toLocaleDateString('de-DE') : 'noch nicht verbunden'}</small
                  ></a
                >${n ? html`<${Badge} tone="warn">${plural(n, 'Aufgabe', 'Aufgaben')}</${Badge}>` : null}<${Switch}
                  disabled=${!can(S, 'agents.edit')}
                  on=${a.enabled}
                  set=${(enabled) => A.saveAgent(a.id, { enabled }, enabled ? `„${a.name}“ arbeitet wieder.` : `„${a.name}“ pausiert.`)}
                  label=${a.name}
                />
              </div>`;
            })}
          </div>`
        : html`<${Empty} icon="sparkles" title="Noch kein Agent"><p>Verbinden Sie Ihren eigenen KI-Assistenten, zum Beispiel ein Programm mit lokalem Sprachmodell.</p></${Empty}>`
    }
    <h2 class="sec">So arbeiten Agenten</h2><ol class="flow"><li><b>Auftrag</b><span>Von Ihnen direkt oder von einer Automation, zum Beispiel „Bereite eine Kündigung vor“.</span></li><li><b>Arbeit</b><span>Der Agent holt den Auftrag ab und liest nur, worauf er Zugriff hat.</span></li><li><b>Freigabe</b><span>Das Ergebnis liegt unter „Aufgaben“, bis Sie es übernehmen.</span></li></ol>
    ${open ? html`<${Connect} onClose=${() => setOpen(false)} />` : null}</${Page}>`;
}

const JOB = {
  open: ['wartet auf den Agenten', 'info'],
  review: ['wartet auf Freigabe', 'warn'],
  done: ['erledigt', 'ok'],
  rejected: ['verworfen', ''],
  failed: ['fehlgeschlagen', 'err'],
};

export function Agent({ id }) {
  const { S, A } = useApp();
  const a = S.agents.find((x) => x.id === id);
  const may = can(S, 'agents.edit');
  const [jobs, setJobs] = useState(null);
  const [doc, setDoc] = useState('');
  const [order, setOrder] = useState('');
  const [error, setError] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const waiting = S.open.filter((t) => t.kind === 'agent' && t.task.sourceId === id);
  const load = () =>
    agentJobs(id)
      .then(setJobs)
      .catch(() => setJobs([]));
  useEffect(() => {
    if (a) load();
  }, [id, !!a, waiting.length]);
  if (!a)
    return html`<${NotFound}
      crumbs=${[CRUMB]}
      title="Diesen Agenten gibt es nicht"
      text="Vielleicht wurde er entfernt."
      back="agents"
      backLabel="Zu den Agenten"
    />`;
  const allowed = S.docs.filter(
    (d) =>
      isRead(d) &&
      (a.scope === 'all' ||
        (a.scope === 'folder'
          ? a.folderId && within(S, a.folderId).includes(d.folder)
          : d.labelIds.includes(a.labelId)))
  );
  const send = async () => {
    if (!order.trim()) return setError('Bitte einen Auftrag eingeben.');
    if (await A.orderAgent(id, { documentId: doc || null, order: order.trim() })) {
      setDoc('');
      setOrder('');
      load();
    }
    return undefined;
  };
  const users = S.automations.filter((x) => JSON.stringify(x.definition).includes(id));
  const remove = () =>
    A.ask(
      `„${a.name}“ entfernen?`,
      'Sein Schlüssel gilt sofort nicht mehr. Automationen, die ihn beauftragen, halten an. Was er erledigt hat, bleibt.',
      () => {
        nav('agents');
        A.deleteAgent(id);
      },
      'Entfernen'
    );
  const rename = (e) => {
    e.preventDefault();
    if (!renaming.trim()) return;
    A.saveAgent(id, { name: renaming.trim() });
    setRenaming(null);
  };
  return html`<${Page} cls="mid" crumbs=${[CRUMB, { t: a.name }]}><header class="head au-h"><span class="ic big-i"><${Icon} n="sparkles" s=${22} /></span><div><h1>${a.name}</h1><p>Eigener Agent, verbunden über MCP.</p></div><div class="acts"><label class="lab"><${Switch} disabled=${!may} on=${a.enabled} set=${(enabled) => A.saveAgent(id, { enabled }, enabled ? `„${a.name}“ arbeitet wieder.` : `„${a.name}“ pausiert.`)} label=${a.name + ' an oder aus'} />${a.enabled ? 'An' : 'Aus'}</label><${Menu} label="Weitere Aktionen" items=${[
    may && { t: 'Umbenennen', icon: 'pencil', run: () => setRenaming(a.name) },
    can(S, 'agents.delete') && { t: 'Entfernen …', icon: 'trash-2', red: true, run: remove },
  ]} /></div></header>
    ${waiting.length ? html`<${Note} tone="warn" icon="circle-help" acts=${html`<${Btn} kind="primary" onClick=${() => nav(taskPath(waiting[0]))}>Prüfen</${Btn}>`}><b>${plural(waiting.length, 'Ergebnis wartet', 'Ergebnisse warten')} auf Ihre Freigabe.</b> ${waiting[0].sub}</${Note}>` : null}
    ${
      may
        ? html`<h2 class="sec">Auftrag geben</h2><section class="box order"><${Select} aria-label="Dokument" disabled=${!a.enabled} value=${doc} set=${setDoc} options=${[['', 'Ohne bestimmtes Dokument'], ...allowed.map((d) => [d.id, d.title])]} /><input aria-label="Auftrag" aria-invalid=${!!error} disabled=${!a.enabled} maxLength=${AGENT_LIMITS.orderMax} placeholder="Was soll der Agent tun?" value=${order} onChange=${(
            e
          ) => {
            setOrder(e.target.value);
            setError(null);
          }} onKeyDown=${(e) => e.key === 'Enter' && send()} /><${Btn} kind="primary" icon="send" disabled=${!a.enabled} onClick=${send}>Beauftragen</${Btn}>${error ? html`<small class="err" role="alert">${error}</small>` : null}</section>`
        : null
    }
    <h2 class="sec">Rechte</h2><fieldset class="plain" disabled=${!may}><${Rights} value=${a.rights} set=${(rights) => A.saveAgent(id, { rights })} /></fieldset>
    <div class="rows box0 mt"><div class="row"><div><b>Zugriff auf</b><small>Andere Dokumente sieht der Agent nicht.</small></div><fieldset class="p-v plain" disabled=${!may}><${Scope} value=${scopeValue(a)} set=${(v) => A.saveAgent(id, scopePatch(v))} /></fieldset></div>
      <div class="row"><div><b>Verbindung</b><small>Schlüssel beginnt mit ${a.tokenPrefix} · ${a.lastUsedAt ? 'zuletzt aktiv am ' + new Date(a.lastUsedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'noch nicht verbunden'}</small></div><${Btn} icon="copy" onClick=${() => A.copy(address(), 'Adresse')}>Adresse</${Btn}></div>
      <div class="row"><div><b>Beauftragt von</b><small>${users.length ? users.map((x) => x.name).join(', ') : 'Noch keiner Automation'}</small></div>${can(S, 'automations.create') ? html`<${Btn} onClick=${() => nav('automations/new')}>Automation bauen</${Btn}>` : null}</div></div>
    <p class="soft foot-p" hidden=${!may}>Schlüssel verloren? Entfernen Sie den Agenten und verbinden Sie ihn neu.</p>
    <h2 class="sec">Verlauf</h2>${
      jobs?.length
        ? html`<div class="rows box0">
            ${jobs.slice(0, 20).map((j) => {
              const [text, tone] = JOB[j.status];
              const known = S.docs.some((d) => d.id === j.documentId);
              return html`<div class="row" key=${j.id}><div><b>${j.order}</b><small>${new Date(j.createdAt).toLocaleDateString('de-DE')}${j.documentTitle ? html` · ${known ? html`<a href=${BASE + 'doc/' + j.documentId}>${j.documentTitle}</a>` : j.documentTitle}` : null}${j.status === 'done' && j.result ? html`<br />${j.result.split('\n')[0]}` : null}</small></div><${Badge} tone=${tone}>${text}</${Badge}></div>`;
            })}
          </div>`
        : html`<p class="soft">${jobs ? 'Noch kein Auftrag.' : 'Wird geladen …'}</p>`
    }
    ${renaming !== null ? html`<${Dialog} title="Umbenennen" onClose=${() => setRenaming(null)} foot=${html`<${Btn} onClick=${() => setRenaming(null)}>Abbrechen</${Btn}><${Btn} kind="primary" disabled=${!renaming.trim()} onClick=${rename}>Speichern</${Btn}>`}><form onSubmit=${rename}><${Field} label="Name"><input value=${renaming} maxLength="60" onChange=${(e) => setRenaming(e.target.value)} /></${Field}></form></${Dialog}>` : null}</${Page}>`;
}
