// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Labels: name, colour, meaning, and which schema they assign. */
import { Fragment, useState } from 'react';

import { Btn, Dialog, Empty, Field, Head, Menu, Page } from '../components/kit.js';
import { Card, FromMarket, ListBar, NoHits, Tag } from '../components/parts.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { matches, plural } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { can } from '../state/model.js';

const COLORS = [
  '#b45309',
  '#0f766e',
  '#0891b2',
  '#1d4ed8',
  '#7c3aed',
  '#be185d',
  '#b91c1c',
  '#4d7c0f',
  '#475569',
];
const colorOf = (t) => t.color || 'var(--dv-color-text-subtle)';

export function LabelsScreen() {
  const { S, A } = useApp();
  const may = can(S, 'labels.edit');
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState('');
  const labels = S.tags.filter((t) => !t.isInbox);
  const list = labels.filter((t) => matches(q, t.name, t.description));
  const view = S.settings.labelsView ?? 'list';
  const used = (t) => S.docs.filter((d) => d.labelIds.includes(t.id)).length;
  const askDelete = (t) => {
    const n = used(t);
    A.ask(
      `Label „${t.name}“ löschen?`,
      n
        ? `Es verschwindet von ${plural(n, 'Dokument', 'Dokumenten')}. Die Dokumente selbst bleiben.`
        : 'Kein Dokument benutzt es.',
      () => A.deleteLabel(t.id)
    );
  };
  const saveMeaning = (t, v) => {
    if (v.trim() !== (t.description ?? '')) A.updateLabel(t.id, { description: v.trim() });
  };
  const schemaFor = (t) => S.schemas.find((x) => x.assign.labelIds.includes(t.id));
  const menu = (t) =>
    html`<${Menu}
      label=${'Aktionen für ' + t.name}
      items=${[
        may && { t: 'Bearbeiten', icon: 'pencil', run: () => setEdit(t) },
        { t: 'Dokumente zeigen', icon: 'files', run: () => nav('documents/label/' + t.id) },
        can(S, 'labels.delete') && {
          t: 'Löschen …',
          icon: 'trash-2',
          red: true,
          run: () => askDelete(t),
        },
      ]}
    />`;
  const card = (t) => {
    const s = schemaFor(t);
    return html`<${Card}
      key=${t.id}
      title=${html`<${Tag} c=${colorOf(t)}>${t.name}</${Tag}>`}
      sub=${t.catalog ? html`<${FromMarket} />` : null}
      side=${menu(t)}
      onClick=${() => setEdit(t)}
    >
      <span>${t.description || html`<span class="soft">Noch keine Bedeutung</span>`}</span>
      <span class="soft num"
        ><a href=${BASE + 'documents/label/' + t.id}>${plural(used(t), 'Dokument', 'Dokumente')}</a
        >${s ? html`<${Fragment}> · weist <a href=${`${BASE}schema/${s.id}/assign`}>${s.name}</a> zu</${Fragment}>` : null}</span
      >
    </${Card}>`;
  };
  const row = (t) => {
    const s = schemaFor(t);
    return html`<tr key=${t.id}>
      <td>
        <${Tag} c=${colorOf(t)}>${t.name}</${Tag}>${t.catalog ? html`<div class="from"><${FromMarket} /></div>` : null}
      </td>
      <td class="lb-d">
        <textarea
          rows="1"
          readonly=${!may}
          key=${t.description ?? ''}
          aria-label=${'Bedeutung von ' + t.name}
          placeholder="Wofür steht das Label? z. B. Rechnungen von Handwerkern"
          maxLength="500"
          defaultValue=${t.description ?? ''}
          onBlur=${(e) => saveMeaning(t, e.target.value)}
          onKeyDown=${(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.target.blur();
          }}
        ></textarea>
      </td>
      <td class="r num"><a href=${BASE + 'documents/label/' + t.id}>${used(t)}</a></td>
      <td>
        ${s ? html`<a href=${`${BASE}schema/${s.id}/assign`}>${s.name}</a>` : html`<span class="soft">–</span>`}
      </td>
      <td>${menu(t)}</td>
    </tr>`;
  };
  return html`<${Page} crumbs=${[{ t: 'Labels' }]}><${Head} title="Labels" text="Labels ordnen Dokumente und können Schemas zuweisen. Die Beschreibung sagt Docuvate, wofür ein Label steht; danach lernt es aus Ihren Bestätigungen.">${can(S, 'labels.create') ? html`<${Btn} kind="primary" icon="plus" onClick=${() => setEdit({})}>Label</${Btn}>` : null}</${Head}>
    ${
      labels.length
        ? html`<${ListBar}
            label="Labels durchsuchen"
            q=${q}
            setQ=${setQ}
            view=${view}
            setView=${(v) => A.keepView({ labelsView: v })}
          />`
        : null
    }
    ${
      !labels.length
        ? html`<${Empty} icon="tags" title="Noch keine Labels">${can(S, 'labels.create') ? html`<p>Übernehmen Sie ein fertiges Label-Set oder legen Sie ein eigenes an.</p><${Btn} kind="primary" icon="store" onClick=${() => nav('marketplace/labels')}>Label-Sets ansehen</${Btn}>` : null}</${Empty}>`
        : !list.length
          ? html`<${NoHits} text="Kein Label passt zur Suche." reset=${() => setQ('')} />`
          : view === 'cards'
            ? html`<div class="tgrid">${list.map(card)}</div>`
            : html`<div class="table box0" tabindex="0" role="region" aria-label="Labels">
                <table class="lb">
                  <thead>
                    <tr>
                      <th>Label</th>
                      <th>Bedeutung</th>
                      <th class="r">Dokumente</th>
                      <th>Weist Schema zu</th>
                      <th><span class="sr">Aktionen</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${list.map(row)}
                  </tbody>
                </table>
              </div>`
    }
    ${edit ? html`<${LabelDialog} t=${edit} onClose=${() => setEdit(null)} />` : null}</${Page}>`;
}

function LabelDialog({ t, onClose }) {
  const { S, A } = useApp();
  const [name, setName] = useState(t.name ?? '');
  const [color, setColor] = useState(t.color ?? COLORS[0]);
  const [meaning, setMeaning] = useState(t.description ?? '');
  const n = name.trim();
  const taken = S.tags.some((x) => x.id !== t.id && x.name.toLowerCase() === n.toLowerCase());
  const save = async () => {
    if (!n || taken) return;
    const made = t.id ? t : await A.createLabel(n);
    if (!made) return;
    const saved = await A.updateLabel(made.id, {
      ...(t.id && n !== t.name ? { name: n } : {}),
      color,
      description: meaning.trim(),
    });
    if (saved) onClose();
  };
  const colors = COLORS.includes(color) ? COLORS : [color, ...COLORS];
  return html`<${Dialog} title=${t.id ? 'Label bearbeiten' : 'Neues Label'} onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="primary" disabled=${!n || taken} onClick=${save}>Speichern</${Btn}>`}><form onSubmit=${(
    e
  ) => {
    e.preventDefault();
    save();
  }}><${Field} label="Name" error=${taken ? 'Diesen Namen gibt es schon.' : null}><input value=${name} maxLength="80" onChange=${(e) => setName(e.target.value)} /></${Field}></form><div class="field"><span>Farbe</span><div class="cols" role="group" aria-label="Farbe">${colors.map((c, i) => html`<button type="button" key=${c} aria-label=${'Farbe ' + (i + 1)} aria-pressed=${color === c} style=${{ background: c }} onClick=${() => setColor(c)}></button>`)}</div></div><${Field} label="Bedeutung" hint="Zum Beispiel: Rechnungen von Handwerkern."><textarea rows="2" maxLength="500" value=${meaning} onChange=${(e) => setMeaning(e.target.value)}></textarea></${Field}></${Dialog}>`;
}
