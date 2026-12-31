// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Values of all documents of one schema as a table: current state and published revisions. */
import { FIELD_REVIEW_CONFIDENCE } from '@docuvate/contracts';
import { Fragment, useEffect, useState } from 'react';

import * as Api from '../api/actions.js';
import { api } from '../api/client.js';
import { Btn, Dialog, Empty, Head, Page, Seg, Switch } from '../components/kit.js';
import { Note } from '../components/parts.js';
import { Select } from '../components/select.js';
import { downloadCsv } from '../lib-csv.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { currencyOf, plural, showMoney, showNumber } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { activeSchemas, can, mayEdit } from '../state/model.js';
import { DOCS_CRUMB, Views } from './documents.js';

const isAmount = (c) => c.fieldType === 'currency' || c.fieldType === 'number';
const needsLook = (v) => v && !v.confirmed && (v.confidence ?? 0) < FIELD_REVIEW_CONFIDENCE;

/** Sums per currency; plain numbers and amounts without a currency stay apart. */
function sumText(rows, column) {
  const sums = {};
  for (const r of rows) {
    const v = r.values[column.key];
    if (v?.numeric == null) continue;
    const cur = column.fieldType === 'currency' ? (currencyOf(v.text) ?? '') : '';
    sums[cur] = (sums[cur] ?? 0) + v.numeric;
  }
  return Object.entries(sums)
    .map(([cur, n]) =>
      cur ? showMoney(n, cur) : showNumber(n, column.fieldType === 'currency' ? 2 : undefined)
    )
    .join(' + ');
}

export function DataViews({ sub }) {
  const { S, A } = useApp();
  const schemas = activeSchemas(S);
  const schema =
    schemas.find((s) => s.id === sub) ??
    schemas.find((s) => S.docs.some((d) => d.schema === s.id)) ??
    schemas[0];
  const [layer, setLayer] = useState('current');
  const [data, setData] = useState(null);
  const [sure, setSure] = useState(false);
  const [group, setGroup] = useState('');
  const [sel, setSel] = useState([]);
  const [revisionsOf, setRevisionsOf] = useState(null);
  const load = () => {
    if (!schema) return;
    setData(null);
    api(`/extraction-schemas/${schema.id}/data?layer=${layer}`)
      .then(setData)
      .catch((e) => setData({ error: e.message }));
  };
  useEffect(() => {
    setSel([]);
    setGroup('');
    load();
  }, [schema?.id, layer]);
  const crumbs = [DOCS_CRUMB, { t: 'Daten' }];
  if (!schema)
    return html`<${Page} crumbs=${crumbs}><${Head} title="Daten"><${Views} on="data" /></${Head}><${Empty} icon="table-2" title="Noch kein Schema"><p>Ein Schema legt fest, welche Angaben als Tabelle erscheinen.</p>${can(S, 'schemas.create') ? html`<${Btn} kind="primary" onClick=${() => nav('marketplace')}>Marktplatz öffnen</${Btn}>` : null}</${Empty}></${Page}>`;

  const columns = data?.columns ?? [];
  const rows = (data?.rows ?? []).filter(
    (r) => !sure || columns.every((c) => !r.values[c.key] || r.values[c.key].confirmed)
  );
  const groupOf = (r) => r.values[group]?.text || '–';
  const groups = group
    ? [...new Set(rows.map(groupOf))].sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))
    : [null];
  // The same titles as everywhere else; the table itself only knows the stored one.
  const docOf = (r) => S.docs.find((d) => d.id === r.documentId);
  const editable = (r) => !docOf(r) || mayEdit(S, docOf(r));
  const titleOf = (r) => docOf(r)?.title ?? r.title;
  const own = rows.filter((r) => !docOf(r) || mayEdit(S, docOf(r), 'documents.publish'));
  const picked = sel.filter((id) => rows.some((r) => r.documentId === id));
  const current = layer === 'current';
  const csv = () =>
    downloadCsv(
      `${schema.name}.csv`,
      ['Dokument', ...columns.map((c) => c.label), 'Fassung', 'Beleg'],
      rows.map((r) => [
        titleOf(r),
        ...columns.map((c) => r.values[c.key]?.text ?? ''),
        r.publishedRevision ?? '',
        `${location.origin}${BASE}doc/${r.documentId}`,
      ])
    );
  const publish = async () => {
    const ids = picked.length ? picked : own.map((r) => r.documentId);
    try {
      const { published } = await Api.publishRows(schema.id, ids);
      A.toast(
        published.length
          ? plural(published.length, 'Fassung', 'Fassungen') + ' veröffentlicht.'
          : 'Diese Fassungen sind schon veröffentlicht.'
      );
      setSel([]);
      load();
    } catch (e) {
      A.toast('Nicht veröffentlicht: ' + e.message);
    }
  };
  const cell = (r, c) => {
    const v = r.values[c.key];
    if (!v?.text) return html`<span class="soft">–</span>`;
    if (current && needsLook(v) && editable(r))
      return html`<a class="stt warn" href=${`${BASE}tasks/${r.documentId}/${c.key}`}
        >${v.text} ?</a
      >`;
    return html`<span
      >${v.text}${current && v.confirmed ? html` <${Icon} n="check" s=${12} c="var(--dv-color-ok)" />` : null}</span
    >`;
  };
  const toggle = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const body = (g) => {
    const list = g === null ? rows : rows.filter((r) => groupOf(r) === g);
    return html`<tbody key=${g ?? '*'}>
      ${
        g === null
          ? null
          : html`<tr class="g">
              <td colspan=${columns.length + 3}><b>${g}</b> ${list.length}</td>
            </tr>`
      }
      ${list.map(
        (r) =>
          html`<tr key=${r.documentId}>
            ${current ? html`<td class="ck"><input type="checkbox" aria-label=${'Auswählen: ' + titleOf(r)} disabled=${!editable(r)} checked=${picked.includes(r.documentId)} onChange=${() => toggle(r.documentId)} /></td>` : null}
            <td><a href=${BASE + 'doc/' + r.documentId}>${titleOf(r)}</a></td>
            ${columns.map((c) => html`<td key=${c.key} class=${isAmount(c) ? 'r num' : 'num'}>${cell(r, c)}</td>`)}
            <td>
              ${r.publishedRevision ? html`<button type="button" class="lnk" onClick=${() => setRevisionsOf({ ...r, title: titleOf(r) })}>${r.publishedRevision}${r.changedSincePublished ? ' · geändert' : ''}</button>` : html`<span class="soft">–</span>`}
            </td>
          </tr>`
      )}
      ${
        columns.some(isAmount)
          ? html`<tr class="sum-r">
              ${current ? html`<td></td>` : null}
              <td>${g === null ? 'Summe' : 'Summe ' + g}</td>
              ${columns.map((c) => html`<td key=${c.key} class="r num">${isAmount(c) ? sumText(list, c) : ''}</td>`)}
              <td></td>
            </tr>`
          : null
      }
    </tbody>`;
  };
  const table = () =>
    html`<div class="table box0" tabindex="0" role="region" aria-label="Tabelle">
      <table>
        <thead>
          <tr>
            ${current ? html`<th class="ck"><input type="checkbox" aria-label="Alle auswählen" disabled=${!own.length} checked=${own.length > 0 && picked.length === own.length} onChange=${() => setSel(picked.length === own.length ? [] : own.map((r) => r.documentId))} /></th>` : null}
            <th>Dokument</th>
            ${columns.map((c) => html`<th key=${c.key} class=${isAmount(c) ? 'r' : ''}>${c.label}</th>`)}
            <th>Fassung</th>
          </tr>
        </thead>
        ${groups.map(body)}
      </table>
    </div>`;
  return html`<${Page} crumbs=${crumbs}><${Head} title="Daten" text=${data && !data.error ? `${plural(rows.length, 'Dokument', 'Dokumente')} mit dem Schema „${schema.name}“` : `Schema „${schema.name}“`}><${Views} on="data" /></${Head}>
    <div class="bar-t"><${Select} aria-label="Schema" value=${schema.id} set=${(id) => nav('data/' + id)} options=${schemas.map((s) => [s.id, `${s.name} (${S.docs.filter((d) => d.schema === s.id).length})`])} />
      <${Seg} label="Stand" value=${layer} set=${setLayer} items=${[
        ['current', 'Aktuell'],
        ['published', 'Veröffentlicht'],
      ]} />
      <${Select} aria-label="Gruppieren" value=${group} set=${setGroup} options=${[['', 'Nicht gruppiert'], ...columns.filter((c) => c.fieldType === 'text').map((c) => [c.key, 'Nach ' + c.label])]} />
      ${current ? html`<span class="lab"><${Switch} on=${sure} set=${setSure} label="Nur bestätigte" />Nur bestätigte</span>` : null}<span class="grow"></span>
      ${current && can(S, 'documents.publish') ? html`<${Btn} icon="send" disabled=${!own.length} onClick=${publish}>${picked.length ? `${picked.length} veröffentlichen` : 'Alle veröffentlichen'}</${Btn}>` : null}${can(S, 'documents.export') ? html`<${Btn} icon="download" disabled=${!rows.length} onClick=${csv}>CSV</${Btn}>` : null}</div>
    ${data?.truncated ? html`<${Note}>Es werden nur die neuesten ${data.rows.length} Dokumente gezeigt und summiert.</${Note}>` : null}
    ${
      !data
        ? html`<p class="soft">Wird geladen …</p>`
        : data.error
          ? html`<${Note} tone="err" acts=${html`<${Btn} onClick=${load}>Noch einmal versuchen</${Btn}>`}>Die Daten konnten nicht geladen werden: ${data.error}</${Note}>`
          : rows.length
            ? table()
            : html`<${Empty} icon="table-2" title=${current ? 'Keine passenden Dokumente' : 'Noch nichts veröffentlicht'}><p>${!current ? 'Veröffentlichte Fassungen bleiben unverändert, auch wenn Sie später etwas korrigieren.' : sure ? 'Kein Dokument ist in allen Feldern bestätigt.' : `Dokumente mit dem Schema „${schema.name}“ erscheinen hier, sobald sie gelesen sind.`}</p>${sure ? html`<${Btn} onClick=${() => setSure(false)}>Alle zeigen</${Btn}>` : null}</${Empty}>`
    }
    ${revisionsOf ? html`<${Revisions} schemaId=${schema.id} row=${revisionsOf} columns=${columns} onClose=${() => setRevisionsOf(null)} />` : null}</${Page}>`;
}

function Revisions({ schemaId, row, columns, onClose }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    api(`/extraction-schemas/${schemaId}/data/${row.documentId}/revisions`)
      .then((r) => setItems(r.items))
      .catch(() => setItems([]));
  }, []);
  const name = (key) => columns.find((c) => c.key === key)?.label ?? key;
  return html`<${Dialog} drawer title=${'Fassungen von ' + row.title} onClose=${onClose}>${
    !items
      ? html`<p class="soft">Wird geladen …</p>`
      : items.map(
          (r) =>
            html`<section key=${r.revision} class="rev">
              <h3>Fassung ${r.revision}</h3>
              <small
                >${r.publishedAt ? `Veröffentlicht am ${new Date(r.publishedAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })} ` : ''}mit
                Schema-Version ${r.schemaVersion}</small
              >${r.values ? html`<dl>${Object.entries(r.values).map(([k, v]) => html`<${Fragment} key=${k}><dt>${name(k)}</dt><dd>${typeof v === 'object' ? (v?.text ?? '–') : v}</dd></${Fragment}>`)}</dl>` : null}
            </section>`
        )
  }</${Dialog}>`;
}
