// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* All documents without a kind in one list, each with a suggestion. Only sure ones are ticked, so
 * nobody agrees to a guess in passing. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../api/client.js';
import { Btn, Dialog, Empty, useNarrow } from '../components/kit.js';
import { Select } from '../components/select.js';
import { Topbar } from '../components/shell.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { plural } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { activeSchemas, mayEdit } from '../state/model.js';
import { adopted, templateOptions, unsorted } from '../state/setup.js';
import { FILE, chooseKind, keepTouched, sortPlan, sortRows } from '../state/sorting.js';
import { loadMarketplace } from './marketplace.js';
import { Evidence } from './tasks.js';

const GROUPS = [
  ['sure', 'Erkannt', 'Diese Dokumente sind ausgewählt. Sie können jede Zuordnung ändern.'],
  [
    'unsure',
    'Unsicher, bitte prüfen',
    'Hier ist Docuvate sich nicht sicher, oder es gibt noch kein Schema dafür. Setzen Sie das Häkchen, wenn der Vorschlag stimmt.',
  ],
  ['none', 'Nicht erkannt', 'Wählen Sie die Dokumentart selbst.'],
];
const CRUMBS = [{ t: 'Aufgaben', href: BASE + 'tasks' }, { t: 'Dokumente zuordnen' }];

export function SortList() {
  const { S, A } = useApp();
  const narrow = useNarrow();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(null);
  const [market, setMarket] = useState(null);
  const [round, setRound] = useState(0);
  const options = activeSchemas(S).filter((s) => s.assign.labelIds.length);
  useEffect(() => {
    // Without the marketplace the own schemas are still there to choose from.
    loadMarketplace()
      .then(setMarket)
      .catch(() => {});
  }, []);
  // What has been sorted helps with the rest, so the suggestions are loaded again after each change.
  const waiting = unsorted(S.docs)
    .map((d) => d.id)
    .sort()
    .join();
  useEffect(() => {
    let current = true;
    setError(null);
    api('/setup/unsorted')
      .then(({ items }) => {
        if (!current) return;
        const mine = S.docs.filter((d) => mayEdit(S, d));
        setRows((old) => keepTouched(sortRows(items, mine, options), old));
      })
      .catch((e) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [round, waiting]);
  const change = (row, next) => setRows(rows.map((r) => (r === row ? next : r)));
  const chosen = rows?.filter((r) => r.on && r.choice) ?? [];
  const save = async () => {
    setBusy(true);
    await A.sortDocs(sortPlan(rows, S.docs), chosen.length);
    setBusy(false);
  };
  const templates = market ? templateOptions(market, adopted(S.schemas), (id) => 'kind:' + id) : [];
  const docOf = (id) => S.docs.find((d) => d.id === id);
  // A document deleted meanwhile is gone from the list as well.
  const list = rows?.filter((r) => docOf(r.id));
  const wide = !narrow && list?.length > 0;
  // The next one takes the place of a document that has been sorted.
  const open = list?.find((r) => r.id === shown) ?? (wide ? list[0] : null);
  const preview = open && docOf(open.id);
  const row = (r) => {
    const doc = docOf(r.id);
    return html`<li key=${r.id} aria-current=${wide && preview === doc ? 'true' : undefined}>
      <input
        type="checkbox"
        aria-label=${`Zuordnen: ${doc.title}`}
        checked=${r.on}
        disabled=${busy || !r.choice}
        onChange=${() => change(r, { ...r, on: !r.on, touched: true })}
      />
      <button type="button" class="lnk" title=${doc.title} onClick=${() => setShown(r.id)}>
        ${doc.title}
      </button>
      <${Select}
        aria-label=${`Dokumentart: ${doc.title}`}
        placeholder="Dokumentart wählen …"
        value=${r.choice}
        disabled=${busy}
        set=${(choice) => change(r, chooseKind(r, choice))}
        options=${[
          ...(r.kind ? [['kind:' + r.kind.id, `${r.kind.name} (neues Schema)`]] : []),
          ...options.map((s) => ['schema:' + s.id, s.name]),
          [FILE, 'Nur ablegen, keine Angaben lesen'],
          ...templates.map((c) => ({
            group: `Neues Schema: ${c.group}`,
            options: c.options.filter(([value]) => value !== 'kind:' + r.kind?.id),
          })),
        ]}
      />
    </li>`;
  };
  const body = error
    ? html`<${Empty} icon="triangle-alert" title="Die Liste konnte nicht geladen werden"><p>${error}</p><${Btn} kind="primary" onClick=${() => setRound(round + 1)}>Erneut versuchen</${Btn}></${Empty}>`
    : !list
      ? html`<p class="soft" role="status">Vorschläge werden geladen …</p>`
      : !list.length
        ? html`<${Empty} icon="circle-check" title="Alle Dokumente sind zugeordnet"><${Btn} kind="primary" onClick=${() => nav('tasks')}>Zu den Aufgaben</${Btn}></${Empty}>`
        : html`<${Fragment}>
            <h1>Dokumente zuordnen</h1>
            <p class="soft">Danach liest Docuvate die passenden Angaben heraus. Aus Ihren Zuordnungen lernt es für die übrigen Dokumente.</p>
            ${GROUPS.map(([id, title, text]) => {
              const group = list.filter((r) => r.group === id);
              return group.length
                ? html`<section key=${id} aria-label=${title}>
                    <h2>${title} <span class="soft num">${group.length}</span></h2>
                    <p class="soft">${text}</p>
                    <ul>
                      ${group.map(row)}
                    </ul>
                  </section>`
                : null;
            })}
            <div class="sort-f"><${Btn} kind="primary" disabled=${busy || !chosen.length} onClick=${save}>${busy ? 'Wird zugeordnet …' : chosen.length ? `${plural(chosen.length, 'Dokument', 'Dokumente')} zuordnen` : 'Keine Dokumente ausgewählt'}</${Btn}></div>
          </${Fragment}>`;
  return html`<${Fragment}><${Topbar} crumbs=${CRUMBS} /><div class="content ui qa-c"><div class=${wide ? 'sort wide' : 'sort'}>
    <div class="sort-l">${body}</div>
    ${wide && preview ? html`<div class="qa-d" tabindex="0" role="region" aria-label=${`Vorschau: ${preview.title}`}><${Evidence} key=${preview.id} doc=${preview} /></div>` : null}</div></div>
    ${narrow && preview ? html`<${Dialog} title=${preview.title} onClose=${() => setShown(null)}><${Evidence} doc=${preview} /></${Dialog}>` : null}</${Fragment}>`;
}
