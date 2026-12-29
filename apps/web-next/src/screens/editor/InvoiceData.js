// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { Badge, Btn, Empty } from '../../components/kit.js';
import { Note } from '../../components/parts.js';
import {
  checkResult,
  invoiceRows,
  lineCells,
  partyLines,
  paymentRows,
  sumRows,
} from '../../editor/eInvoice.js';
import { html } from '../../lib/html.js';

const Rows = ({ rows }) =>
  html`<dl class="kv">
    ${rows.flatMap(([label, value], i) => [html`<dt key=${'t' + i}>${label}</dt>`, html`<dd key=${'d' + i}>${value}</dd>`])}
  </dl>`;

const Section = ({ title, children }) =>
  html`<section aria-label=${title}>
    <h4>${title}</h4>
    ${children}
  </section>`;

function Party({ title, party }) {
  const { name, address, details } = partyLines(party);
  return html`<${Section} title=${title}>
    <address><b>${name}</b>${address.map((line, i) => html`<span key=${i}>${line}</span>`)}</address>
    ${details.length ? html`<${Rows} rows=${details} />` : null}
  </${Section}>`;
}

const List = ({ items }) =>
  html`<ul>
    ${items.map((x, i) => html`<li key=${i}>${x}</li>`)}
  </ul>`;

function Check({ invoice }) {
  const { format, errors, hints } = checkResult(invoice);
  const incomplete = invoice.check.format === 'incomplete';
  return html`<${Section} title="Prüfung">
    ${format ? html`<${Note} tone="warn">${format}</${Note}>` : null}
    ${errors.length ? html`<${Note} tone="err"><b>Pflichtangaben oder Beträge stimmen nicht</b><${List} items=${errors} /></${Note}>` : null}
    ${hints.length ? html`<${Note}><b>Bitte ansehen</b><${List} items=${hints} /></${Note}>` : null}
    ${
      incomplete
        ? null
        : html`<p class="muted">
            ${errors.length || hints.length ? '' : 'Pflichtangaben sind vorhanden, die Beträge passen zueinander. '}Ob
            Preise und Leistung stimmen, prüft Docuvate nicht.
          </p>`
    }
  </${Section}>`;
}

/** What the XML of a ZUGFeRD or XRechnung file says, in place of the document's page. */
export function InvoiceData({ docId, docState }) {
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    api(`/documents/${docId}/e-invoice`)
      .then((d) => alive && setInvoice(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [docId, docState, attempt]);
  if (error)
    return html`<div class="invoice"><${Empty} icon="file-warning" title="Die Rechnungsdaten konnten nicht geladen werden.">
      <p>${error}</p><${Btn} onClick=${() => setAttempt((n) => n + 1)}>Erneut versuchen</${Btn}>
    </${Empty}></div>`;
  if (!invoice)
    return html`<div class="invoice muted" role="status">Rechnungsdaten werden geladen …</div>`;
  const d = invoice;
  const payment = paymentRows(d);
  const reasons = d.taxes.map((x) => x.exemptionReason).filter(Boolean);
  return html`<article class="invoice" aria-label="Rechnungsdaten">
    <header>
      <h3>${d.typeName ?? 'Rechnung'} ${d.number}</h3>
      <${Badge}>${d.profile ?? 'E-Rechnung'}</${Badge}>
      <p class="muted">${d.container === 'pdf' ? 'Gelesen aus der XML-Datei, die in der PDF-Datei steckt.' : 'Gelesen aus der XML-Datei. Die Seitenansicht hat Docuvate daraus erstellt.'}</p>
    </header>
    <${Check} invoice=${d} />
    <div class="cols">
      <${Party} title="Rechnungssteller" party=${d.seller} />
      <${Party} title="Rechnungsempfänger" party=${d.buyer} />
    </div>
    <${Section} title="Angaben zur Rechnung"><${Rows} rows=${invoiceRows(d)} /></${Section}>
    ${
      d.lines.length
        ? html`<${Section} title="Positionen"><div class="lines" tabIndex=${0} role="region" aria-label="Tabelle der Positionen"><table class="grid">
          <thead><tr><th>Pos.</th><th>Bezeichnung</th><th class="r">Menge</th><th class="r">Einzelpreis</th><th class="r">USt.</th><th class="r">Netto</th></tr></thead>
          <tbody>${d.lines.map((line, i) => {
            const c = lineCells(line, d.currency);
            return html`<tr key=${i}>
              <td class="num">${line.id}</td>
              <td>
                ${line.name}${c.details.map((x, j) => html`<small key=${j} class="muted">${x}</small>`)}
              </td>
              <td class="r num">${c.quantity}</td>
              <td class="r num">${c.unitPrice}</td>
              <td class="r num">${c.vatRate}</td>
              <td class="r num">${c.netAmount}</td>
            </tr>`;
          })}</tbody>
        </table></div></${Section}>`
        : null
    }
    <${Section} title="Summen">
      <table class="sums"><tbody>${sumRows(d).map(
        ([label, value, strong], i) =>
          html`<tr key=${i} class=${strong ? 'total' : ''}>
            <th scope="row">${label}</th>
            <td class="num">${value}</td>
          </tr>`
      )}</tbody></table>
      ${reasons.map((x, i) => html`<p key=${i} class="muted">${x}</p>`)}
    </${Section}>
    ${payment.length ? html`<${Section} title="Zahlung"><${Rows} rows=${payment} /></${Section}>` : null}
    ${d.notes.length ? html`<${Section} title="Hinweise">${d.notes.map((x, i) => html`<p key=${i} class="free">${x}</p>`)}</${Section}>` : null}
    ${d.attachments.length ? html`<${Section} title="Anhänge in der XML-Datei">${d.attachments.map((x, i) => html`<p key=${i}>${x}</p>`)}</${Section}>` : null}
  </article>`;
}
