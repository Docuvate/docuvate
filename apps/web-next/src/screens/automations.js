// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Automations: list, one page each (parameters, steps, history) and the ready-made ones. */
import {
  AUTOMATION_ICONS,
  EMPTY_AUTOMATION,
  automationFromTemplate,
  automationProblem,
} from '@docuvate/contracts';
import { Fragment, useEffect, useState } from 'react';

import { automationRuns, getMarketplace } from '../api/actions.js';
import {
  Badge,
  Btn,
  Dialog,
  Empty,
  Field,
  Head,
  IconPick,
  Menu,
  Page,
  Switch,
} from '../components/kit.js';
import { Note, Tabs, Tag } from '../components/parts.js';
import { NotFound } from '../components/ui.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { usePersisted } from '../lib/store.js';
import { freeName, plural } from '../lib/values.js';
import {
  VALUE_TYPES,
  describeAction,
  describeCondition,
  describeEvent,
} from '../state/automationText.js';
import { useApp } from '../state/context.js';
import { can, isRead } from '../state/model.js';
import { Builder, Value } from './builder.js';
import { taskPath } from './tasks.js';

const CRUMB = { t: 'Automationen', href: BASE + 'automations' };
const isEmpty = (def) => !def.actions.length && !def.question;

/** The steps in plain words. */
function Flow({ def, refs }) {
  const q = def.question;
  return html`<ol class="flow">
    <li>
      <b>Wenn</b>
      <div>
        ${def.events.map((e, i) => html`<div key=${i}>${i ? html`<em>oder</em> ` : null}${describeEvent(def, e, refs)}</div>`)}${def.conditions.map((c, i) => html`<div key=${'c' + i} class="cond"><em>${i ? (def.mode === 'any' ? 'oder' : 'und') : 'und dabei'}</em> ${describeCondition(def, c, refs)}</div>`)}
      </div>
    </li>
    ${
      def.actions.length
        ? html`<li>
            <b>Dann</b>
            <div>
              ${def.actions.map((x, i) => html`<div key=${i}>${describeAction(def, x, refs)}</div>`)}
            </div>
          </li>`
        : null
    }
    ${
      q
        ? html`<li>
            <b>Fragt</b>
            <div>
              <div>${q.text.de}</div>
              ${q.answers.map((x, i) => html`<div key=${i} class="cond"><${Tag}>${x.label.de || '…'}</${Tag}> ${describeAction(def, x, refs)}</div>`)}
            </div>
          </li>`
        : null
    }
  </ol>`;
}

/** Makes a copy that belongs to this workspace and refers to its template. */
async function adoptTemplate(S, A, t) {
  const name = freeName(
    t.name,
    S.automations.map((a) => a.name)
  );
  const id = await A.createAutomation({
    name,
    icon: t.icon,
    definition: t.definition,
    catalog: { id: t.id, version: t.version },
  });
  if (id) nav('automation/' + id);
}

/** What Docuvate always does. Shown so people know it, without switches that would do nothing. */
function core(S) {
  const read = S.docs.filter(isRead);
  return [
    {
      icon: 'copy',
      name: 'Doppelte Dokumente erkennen',
      text: 'Vergleicht jedes neue Dokument mit dem Bestand und fragt bei gleichem Inhalt.',
      count: `${plural(read.length, 'Dokument', 'Dokumente')} geprüft`,
    },
    {
      icon: 'tags',
      name: 'Dokumente einordnen',
      text: 'Erkennt die Dokumentart und liest die Angaben aus dem passenden Schema.',
      count: `${plural(read.filter((d) => d.schema).length, 'Dokument', 'Dokumente')} eingeordnet`,
    },
    {
      icon: 'circle-help',
      name: 'Lücken schließen',
      text: 'Fragt nach, wenn eine Angabe fehlt oder unsicher ist.',
      count:
        plural(S.open.filter((t) => t.kind === 'value').length, 'Aufgabe', 'Aufgaben') + ' offen',
    },
  ];
}

function NewAutomation({ onClose }) {
  const { S, A } = useApp();
  const make = async (name, icon, definition) => {
    onClose();
    const id = await A.createAutomation({ name, icon, definition });
    if (id) nav(`automation/${id}/edit`);
  };
  const free = (name) =>
    freeName(
      name,
      S.automations.map((a) => a.name)
    );
  return html`<${Dialog} title="Neue Automation" onClose=${onClose}><div class="picks"><button type="button" onClick=${() => make(free('Neue Automation'), 'workflow', { ...EMPTY_AUTOMATION, events: [{ id: 'read' }] })}><${Icon} n="plus" s=${20} /><span><b>Selbst bauen</b><small>Ereignis, Bedingungen, Aktionen und Frage festlegen.</small></span></button><button type="button" onClick=${() => {
    onClose();
    nav('marketplace/automations');
  }}><${Icon} n="store" s=${20} /><span><b>Aus dem Marktplatz</b><small>Fertige Automation übernehmen und anpassen.</small></span></button></div>
    ${
      S.automations.length
        ? html`<h3 class="sec">Vorhandene kopieren</h3>
            <div class="chips">
              ${S.automations.map((a) => html`<${Btn} key=${a.id} onClick=${() => make(free(a.name), a.icon, a.definition)}>${a.name}</${Btn}>`)}
            </div>`
        : null
    }</${Dialog}>`;
}

export function Automations({ create }) {
  const { S, A } = useApp();
  const close = () => nav('automations', { replace: true });
  return html`<${Page} cls="mid" crumbs=${[{ t: 'Automationen' }]}><${Head} title="Automationen" text="Jede wartet auf ein Ereignis, erledigt etwas und fragt Sie, wenn sie eine Entscheidung braucht.">${can(S, 'automations.create') ? html`<${Fragment}><${Btn} icon="store" onClick=${() => nav('marketplace/automations')}>Marktplatz</${Btn}><${Btn} kind="primary" icon="plus" onClick=${() => nav('automations/new')}>Neue Automation</${Btn}></${Fragment}>` : null}</${Head}>
    ${
      S.automations.length
        ? html`<div class="rows box0 tight">
            ${S.automations.map(
              (a) =>
                html`<div class="row" key=${a.id}>
                  <${Icon} n=${a.icon} s=${20} /><a href=${BASE + 'automation/' + a.id}
                    ><b>${a.name}</b
                    ><small
                      >${a.problem ?? describeEvent(a.definition, a.definition.events[0], S.references)}</small
                    ></a
                  >${a.waiting ? html`<${Badge} tone="warn">${plural(a.waiting, 'Aufgabe', 'Aufgaben')}</${Badge}>` : null}<${Switch}
                    disabled=${(!!a.problem && !a.enabled) || !can(S, 'automations.edit')}
                    on=${a.enabled}
                    set=${(enabled) => A.saveAutomation(a.id, { enabled }, enabled ? `„${a.name}“ läuft jetzt.` : `„${a.name}“ ist aus.`)}
                    label=${a.name}
                  />
                </div>`
            )}
          </div>`
        : html`<${Empty} icon="workflow" title="Noch keine eigene Automation">${can(S, 'automations.create') ? html`<p>Bauen Sie eine eigene oder nehmen Sie eine fertige aus dem Marktplatz.</p>` : null}</${Empty}>`
    }
    <h2 class="sec">Das macht Docuvate immer</h2><div class="rows box0">${core(S).map(
      (x) =>
        html`<div class="row" key=${x.name}>
          <${Icon} n=${x.icon} s=${20} />
          <div><b>${x.name}</b><small>${x.text}</small></div>
          <small class="num">${x.count}</small>
        </div>`
    )}</div>
    ${create && can(S, 'automations.create') ? html`<${NewAutomation} onClose=${close} />` : null}</${Page}>`;
}

function Rename({ a, onClose }) {
  const { S, A } = useApp();
  const [name, setName] = useState(a.name);
  const n = name.trim();
  const taken = S.automations.some(
    (x) => x.id !== a.id && x.name.trim().toLowerCase() === n.toLowerCase()
  );
  const save = () => {
    if (!n || taken) return;
    A.saveAutomation(a.id, { name: n });
    onClose();
  };
  return html`<${Dialog} title="Umbenennen" onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="primary" disabled=${!n || taken} onClick=${save}>Speichern</${Btn}>`}><form onSubmit=${(
    e
  ) => {
    e.preventDefault();
    save();
  }}><${Field} label="Name" error=${taken ? 'Diesen Namen gibt es schon.' : null}><input value=${name} maxLength="60" onChange=${(e) => setName(e.target.value)} /></${Field}></form></${Dialog}>`;
}

const RUN = {
  running: ['läuft', 'info'],
  done: ['erledigt', 'ok'],
  waiting: ['wartet auf Sie', 'warn'],
  answered: ['beantwortet', 'ok'],
  failed: ['fehlgeschlagen', 'err'],
};
const deletes = (a) => a.definition.actions.some((x) => x.id === 'delete');
function History({ a }) {
  const { S } = useApp();
  const [runs, setRuns] = useState(null);
  useEffect(() => {
    automationRuns(a.id)
      .then(setRuns)
      .catch(() => setRuns([]));
  }, [a.id, a.runs, a.waiting]);
  if (!runs) return html`<p class="soft">Wird geladen …</p>`;
  if (!runs.length)
    return html`<p class="soft">
      ${deletes(a) ? 'Hier steht, was nicht geklappt hat. Der Eintrag eines gelöschten Dokuments wird mit ihm gelöscht.' : 'Noch nichts erledigt. Sobald etwas passiert, steht es hier.'}
    </p>`;
  return html`<div class="rows box0">
    ${runs.slice(0, 20).map((r) => {
      const [text, tone] = RUN[r.status];
      const known = S.docs.some((d) => d.id === r.documentId);
      return html`<div class="row" key=${r.id}><time class="num soft">${new Date(r.createdAt).toLocaleDateString('de-DE')}</time><div><b>${r.steps.join(' · ') || 'Zugetroffen'}</b><small>${known ? html`<a href=${BASE + 'doc/' + r.documentId}>${r.documentTitle}</a>` : r.documentTitle}</small></div><${Badge} tone=${tone}>${text}</${Badge}></div>`;
    })}
  </div>`;
}

/** The marketplace entry an automation was copied from; null when it is not there any more. */
function useTemplate(id) {
  const [template, setTemplate] = useState(null);
  useEffect(() => {
    if (!id) return;
    getMarketplace()
      .then((m) => setTemplate(m.automations.find((t) => t.id === id) ?? null))
      .catch(() => {});
  }, [id]);
  return template;
}

export function Automation({ id, tab }) {
  const { S, A } = useApp();
  const a = S.automations.find((x) => x.id === id);
  // Changes to the steps are a draft in this browser until they are taken over.
  const [draft, setDraft] = usePersisted('automation.' + id, null);
  const [dialog, setDialog] = useState(null);
  if (!a)
    return html`<${NotFound}
      crumbs=${[CRUMB]}
      title="Diese Automation gibt es nicht"
      text="Vielleicht wurde sie gelöscht."
      back="automations"
      backLabel="Zu den Automationen"
    />`;
  const refs = S.references;
  const def = draft ?? a.definition;
  const may = can(S, 'automations.edit');
  const building = tab === 'edit' && may;
  const template = useTemplate(a.catalog?.id);
  const outdated = !!template && template.version > a.catalog.version;
  const fresh = isEmpty(a.definition);
  const blocker = draft ? automationProblem(draft, refs) : null;
  const waiting = S.open.filter((t) => t.kind === 'automation' && t.task.sourceId === id);
  const apply = async () => {
    const ok = await A.saveAutomation(
      id,
      { definition: draft, ...(fresh ? { enabled: true } : {}) },
      fresh ? `„${a.name}“ läuft jetzt.` : 'Der neue Ablauf gilt.'
    );
    if (!ok) return;
    setDraft(null);
    nav('automation/' + id);
  };
  const setParameter = (p, value) =>
    A.saveAutomation(id, {
      definition: {
        ...a.definition,
        parameters: a.definition.parameters.map((x) => (x.id === p.id ? { ...x, value } : x)),
      },
    });
  const remove = () =>
    A.ask(
      `„${a.name}“ löschen?`,
      'Die Automation läuft dann nicht mehr, offene Fragen verschwinden. Was sie erledigt hat, bleibt.',
      async () => {
        nav('automations');
        if (await A.deleteAutomation(id)) setDraft(null);
      }
    );
  const takeOver = () =>
    A.ask(
      'Neue Version der Vorlage übernehmen?',
      'Der Ablauf der Vorlage ersetzt Ihren. Werte der Parameter, die es weiter gibt, bleiben.',
      async () => {
        const ok = await A.saveAutomation(
          id,
          {
            definition: automationFromTemplate(template, a.definition),
            catalog: { id: template.id, version: template.version },
          },
          'Der Ablauf der Vorlage gilt.'
        );
        if (ok) setDraft(null);
      },
      'Übernehmen'
    );
  const runAll = () =>
    deletes(a)
      ? A.ask(
          'Auf vorhandene Dokumente anwenden?',
          'Alle Dokumente, auf die der Ablauf zutrifft, werden sofort und endgültig gelöscht.',
          () => A.runAutomation(id)
        )
      : A.runAutomation(id);
  const copy = async () => {
    const made = await A.createAutomation({
      name: freeName(
        a.name,
        S.automations.map((x) => x.name)
      ),
      icon: a.icon,
      definition: a.definition,
      ...(a.catalog ? { catalog: a.catalog } : {}),
    });
    if (made) nav(`automation/${made}/edit`);
  };
  return html`<${Page} cls=${building ? 'wide-b' : 'mid'} crumbs=${[CRUMB, { t: a.name }]}><header class="head au-h">${may ? html`<button type="button" class="ic big-i" aria-label="Symbol ändern" title="Symbol ändern" onClick=${() => setDialog('icon')}><${Icon} n=${a.icon} s=${22} /></button>` : html`<span class="ic big-i"><${Icon} n=${a.icon} s=${22} /></span>`}<div><h1>${a.name}</h1></div>
      <div class="acts"><label class="lab"><${Switch} disabled=${(!!a.problem && !a.enabled) || !may} on=${a.enabled} set=${(enabled) => A.saveAutomation(id, { enabled }, enabled ? `„${a.name}“ läuft jetzt.` : `„${a.name}“ ist aus.`)} label=${a.name + ' an oder aus'} />${a.enabled ? 'An' : 'Aus'}</label><${Menu} label="Weitere Aktionen" items=${[
        may && { t: 'Umbenennen', icon: 'pencil', run: () => setDialog('name') },
        may && { t: 'Symbol ändern', icon: 'image', run: () => setDialog('icon') },
        can(S, 'automations.create') && { t: 'Duplizieren', icon: 'copy', run: copy },
        can(S, 'automations.delete') && {
          t: 'Löschen …',
          icon: 'trash-2',
          red: true,
          run: remove,
        },
      ]} /></div></header>
    <${Tabs} label="Teile der Automation" value=${building} items=${[
      [false, 'Übersicht', BASE + 'automation/' + id],
      may && [true, 'Ablauf bearbeiten', BASE + 'automation/' + id + '/edit'],
    ].filter(Boolean)} />
    ${
      draft
        ? html`<${Note} tone="warn" icon=${blocker ? 'triangle-alert' : 'pencil'} acts=${html`<${Fragment}><${Btn} onClick=${() => A.ask('Entwurf verwerfen?', 'Alle Änderungen am Ablauf gehen verloren.', () => setDraft(null), 'Verwerfen')}>Verwerfen</${Btn}><${Btn} kind="primary" disabled=${!!blocker} onClick=${apply}>${fresh ? 'Einschalten' : 'Übernehmen'}</${Btn}></${Fragment}>`}>${blocker ?? (fresh ? 'Der Ablauf ist fertig. Schalten Sie ihn ein, dann läuft die Automation.' : 'Ihre Änderungen sind ein Entwurf. Bis Sie ihn übernehmen, gilt der bisherige Ablauf.')}</${Note}>`
        : null
    }
    ${
      building
        ? html`<${Builder} def=${def} set=${setDraft} />`
        : html`<${Fragment}>
      ${!draft && a.problem ? html`<${Note} tone="warn" acts=${fresh && may && html`<${Btn} kind="primary" onClick=${() => nav(`automation/${id}/edit`)}>Ablauf bauen</${Btn}>`}>${a.problem}</${Note}>` : null}
      ${may && !draft && !fresh && !a.problem && !a.enabled ? html`<${Note} acts=${html`<${Btn} kind="primary" onClick=${() => A.saveAutomation(id, { enabled: true }, `„${a.name}“ läuft jetzt.`)}>Einschalten</${Btn}>`}>Die Automation ist fertig eingestellt, aber noch ausgeschaltet.</${Note}>` : null}
      ${outdated && may ? html`<${Note} icon="sparkles" acts=${html`<${Fragment}><${Btn} onClick=${() => setDialog('template')}>Ansehen</${Btn}><${Btn} kind="primary" onClick=${takeOver}>Übernehmen</${Btn}></${Fragment}>`}>Die Vorlage „${template.name}“ gibt es in Version ${template.version}. Ihre Kopie bleibt, wie sie ist, bis Sie sie übernehmen.</${Note}>` : null}
      ${waiting.length ? html`<${Note} tone="warn" icon="circle-help" acts=${html`<${Btn} kind="primary" onClick=${() => nav(taskPath(waiting[0]))}>Erledigen</${Btn}>`}><b>${plural(waiting.length, 'Aufgabe wartet', 'Aufgaben warten')} auf Sie.</b> ${waiting[0].sub}</${Note}>` : null}
      ${
        a.definition.parameters.length
          ? html`<h2 class="sec">Parameter</h2>
              <fieldset class="rows box0" disabled=${!may}>
                ${a.definition.parameters.map(
                  (p) =>
                    html`<div class="row" key=${p.id}>
                      <div><b>${p.name}</b><small>${VALUE_TYPES[p.type]}</small></div>
                      <div class="p-v">
                        <${Value}
                          key=${JSON.stringify(p.value)}
                          type=${p.type}
                          value=${p.value}
                          label=${p.name}
                          set=${(v) => setParameter(p, v)}
                        />
                      </div>
                    </div>`
                )}
              </fieldset>`
          : null
      }
      <h2 class="sec">Ablauf</h2>${fresh ? html`<p class="soft">Noch kein Ablauf.</p>` : html`<${Flow} def=${a.definition} refs=${refs} />`}
      ${fresh || !may ? null : html`<div class="btns"><${Btn} icon="play" disabled=${!a.enabled} title=${a.enabled ? '' : 'Zuerst einschalten'} onClick=${runAll}>Auf vorhandene Dokumente anwenden</${Btn}></div>`}
      ${template ? html`<p class="soft">Eigene Kopie der Vorlage <a href=${BASE + 'marketplace/automations'}>${template.name}</a> aus dem Marktplatz, Version ${a.catalog.version}.</p>` : null}
      <h2 class="sec">Verlauf</h2><${History} a=${a} /></${Fragment}>`
    }
    ${dialog === 'template' && template ? html`<${TemplateDialog} t=${template} onClose=${() => setDialog(null)} view />` : null}${dialog === 'name' ? html`<${Rename} a=${a} onClose=${() => setDialog(null)} />` : null}${dialog === 'icon' ? html`<${IconPick} value=${a.icon} icons=${AUTOMATION_ICONS} set=${(icon) => A.saveAutomation(id, { icon }, 'Symbol geändert.')} onClose=${() => setDialog(null)} />` : null}</${Page}>`;
}

/** One ready-made automation in the marketplace. */
export function TemplateDialog({ t, onClose, view }) {
  const { S, A } = useApp();
  return html`<${Dialog} drawer title=${t.name} onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Schließen</${Btn}>${
    view || !can(S, 'automations.create')
      ? null
      : html`<${Btn} kind="primary" onClick=${() => {
          onClose();
          adoptTemplate(S, A, t);
        }}>Übernehmen</${Btn}>`
  }`}><p>${t.desc}</p><p class="soft">${t.category} · von Docuvate</p><${Flow} def=${t.definition} refs=${S.references} />${
    t.definition.parameters.length
      ? html`<h3 class="sec">Parameter</h3>
          <div class="chips">
            ${t.definition.parameters.map((p) => html`<${Tag} key=${p.id}>${p.name}</${Tag}>`)}
          </div>
          <p class="soft">
            Sie erhalten eine eigene Kopie mit Verweis auf die Vorlage. Werte und Ablauf ändern Sie
            nur dort.
          </p>`
      : null
  }</${Dialog}>`;
}
