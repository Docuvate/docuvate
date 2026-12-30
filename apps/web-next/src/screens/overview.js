// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Overview: all schemas on one time axis, then what needs an answer, what comes next, and spending.
 * An archive without documents or schemas is set up here first. */
import { useState } from 'react';

import { Btn, Head, Page } from '../components/kit.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { dueText, plural, showDate, showMoney, today } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { can, dates, folderPath, isRead, maySetUp, schemaOf, sums } from '../state/model.js';
import { STARTERS } from '../state/starters.js';
import { taskPath } from './tasks.js';
import { Timeline, moneyText } from './timeline.js';

const CRUMBS = [{ t: 'Übersicht' }];

export function Overview() {
  const { S } = useApp();
  // Without a schema nothing can be read from a document, so the set-up stays until there is one.
  if ((!S.docs.length || !S.schemas.length) && maySetUp(S)) return html`<${Welcome} />`;
  const now = today();
  const next = dates(S)
    .filter((x) => x.date >= now)
    .slice(0, 4);
  return html`<${Page} crumbs=${CRUMBS}><${Head} title="Übersicht" />
    <section class="box tl-card" data-tour="data"><${Timeline} /></section>
    <div class="trio">
      <section class="box"><h2>Aufgaben</h2>${
        S.open.length
          ? html`${S.open.slice(0, 4).map(
              (t) =>
                html`<a key=${t.id} class="due q" href=${BASE + taskPath(t)}
                  ><span><b>${t.short}</b><small>${t.sub}</small></span
                  ><${Icon} n="chevron-right"
                /></a>`
            )}<${Btn} kind="primary" onClick=${() => nav('tasks')}>${S.open.length === 1 ? 'Aufgabe erledigen' : `Alle ${S.open.length} erledigen`}</${Btn}>`
          : html`<p class="done-q">
              <${Icon}
                n="circle-check"
                s=${20}
                c="var(--dv-color-ok)"
              />${S.docs.every(isRead) ? 'Alle Dokumente sind vollständig gelesen.' : 'Docuvate liest noch. Danach steht hier, was offen ist.'}
            </p>`
      }</section>
      <section class="box"><h2>Was als Nächstes kommt</h2>${
        next.length
          ? next.map(
              (x) =>
                html`<a key=${x.id} class="due" href=${`${BASE}doc/${x.doc.id}/${x.key}`}
                  ><time>${showDate(x.date, { day: 'numeric', month: 'short' })}</time
                  ><span
                    ><b>${x.doc.title}</b
                    ><small
                      >${x.name}${x.sure ? '' : ', noch unsicher'} · ${dueText(x.date)}</small
                    ></span
                  >${x.amount ? html`<b class="num">${showMoney(x.amount.v, x.amount.cur)}</b>` : null}</a
                >`
            )
          : html`<p class="soft">Keine Fristen in Sicht.</p>`
      }<a class="more" href=${BASE + 'deadlines'}>Zum Kalender</a></section>
      <${Spending} />
    </div></${Page}>`;
}

/** What this month's documents cost, by top folder. Only amounts with the role "to pay" count. */
function Spending() {
  const { S } = useApp();
  const now = today();
  const month = now.slice(0, 7);
  const docs = S.docs.filter((d) => {
    const s = schemaOf(S, d);
    if (!s || !isRead(d) || d.dupOf) return false;
    const pays = s.fields.some(
      (f) =>
        f.role === 'payable' && d.fields.some((x) => x.key === f.key && typeof x.value === 'number')
    );
    if (!pays) return false;
    const issued = s.fields.find((f) => f.type === 'date' && !f.role);
    const v = issued && d.fields.find((x) => x.key === issued.key && !x.bad)?.value;
    // A running contract is no expense of the month it was signed in.
    if (s.fields.some((f) => ['term_end', 'notice_deadline', 'valid_until'].includes(f.role)))
      return false;
    return (v || d.date).startsWith(month);
  });
  const total = sums(S, docs);
  const byFolder = new Map();
  for (const d of docs) {
    let f = S.folders.find((x) => x.id === d.folder);
    while (f?.parentId) f = S.folders.find((x) => x.id === f.parentId);
    const key = f?.id ?? '';
    byFolder.set(key, [...(byFolder.get(key) ?? []), d]);
  }
  const main = 'EUR' in total ? 'EUR' : Object.keys(total)[0];
  const bars = [...byFolder]
    .map(([id, list]) => ({ id, sum: sums(S, list) }))
    .sort((a, b) => (b.sum[main] ?? 0) - (a.sum[main] ?? 0))
    .slice(0, 5);
  const top = Math.max(1, ...bars.map((b) => b.sum[main] ?? 0));
  return html`<section class="box">
    <h2>Ausgaben im ${showDate(now, { month: 'long' })}</h2>
    ${
      docs.length
        ? html`<div class="total num">${moneyText(total)}</div>
            ${bars.map(
              (b) =>
                html`<a
                  key=${b.id}
                  class="spend"
                  href=${BASE + (b.id ? 'documents/folder/' + b.id : 'documents')}
                  ><span>${b.id ? folderPath(S, b.id) : 'Kein Ordner'}</span
                  ><i><u style=${{ width: ((b.sum[main] ?? 0) / top) * 100 + '%' }}></u></i
                  ><span class="num">${moneyText(b.sum)}</span></a
                >`
            )}${Object.keys(total).length > 1 ? html`<p class="soft">Verschiedene Währungen werden nicht zusammengerechnet.</p>` : null}`
        : html`<p class="soft">In diesem Monat sind noch keine Rechnungen da.</p>`
    }
  </section>`;
}

/* First visit: whose documents are these, import, decide. */
function Welcome() {
  const { S, A } = useApp();
  const [busy, setBusy] = useState(null);
  const ready = S.schemas.length > 0;
  const start = async (s) => {
    setBusy(s.id);
    await A.setUp(s);
    setBusy(null);
  };
  return html`<${Page} crumbs=${CRUMBS} cls="narrow"><${Head} title="Willkommen bei Docuvate" text="In drei Schritten zu einem sauberen Dokumentenbestand." /><ol class="start">
    <li data-tour="setup"><b>Wessen Dokumente sind das?</b>${
      ready
        ? html`<p>${plural(S.schemas.length, 'Schema', 'Schemas')}, ${plural(S.folders.length, 'Ordner', 'Ordner')} und ${plural(S.tags.filter((t) => !t.isInbox).length, 'Label', 'Labels')} sind angelegt. Alles lässt sich ändern.</p><${Btn} icon="layers" onClick=${() => nav('schemas')}>Ansehen</${Btn}>`
        : html`<p>
              Docuvate legt passende Ordner, Schemas und Labels an. Das lässt sich jederzeit ändern.
            </p>
            <div class="starts">
              ${STARTERS.map((s) => html`<button type="button" key=${s.id} disabled=${!!busy} aria-busy=${busy === s.id} onClick=${() => start(s)}><${Icon} n=${busy === s.id ? 'loader' : s.icon} s=${22} /><b>${s.name}</b><small>${busy === s.id ? 'Wird eingerichtet …' : s.desc}</small></button>`)}
            </div>
            <a href=${BASE + 'marketplace'}>Lieber einzeln aus dem Marktplatz wählen</a>`
    }</li>
    <li><b>Dokumente importieren</b><p>PDF, Fotos, Scans oder Office-Dateien. Mehrere auf einmal sind kein Problem.</p>${can(S, 'documents.create') ? html`<${Btn} kind=${ready ? 'primary' : ''} icon="upload" onClick=${() => A.setImportOpen(true)}>Importieren</${Btn}>` : null}</li>
    <li><b>Aufgaben erledigen</b><p>Was Docuvate nicht sicher weiß, wird eine Aufgabe. Alles andere müssen Sie nicht ansehen. Danach können Automationen und Agenten übernehmen.</p></li></ol></${Page}>`;
}
