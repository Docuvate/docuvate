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
  officialResult,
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

function OfficialRules({ invoice }) {
  const result = officialResult(invoice);
  if (!result) return null;
  const { tone, title, findings, more, ruleSets } = result;
  return html`<${Section} title="Amtliche Prüfregeln">
    <${Note} tone=${tone === 'ok' ? undefined : tone} icon=${tone === 'ok' ? 'check' : undefined}>${title}</${Note}>
    ${
      findings.length
        ? html`<details class="rules" open=${findings.length <= 3}>
            <summary>Verstöße und Hinweise ansehen</summary>
            <ul>
              ${findings.map(
                (f, i) =>
                  html`<li key=${i}>
                    <b>${f.head}</b>
                    <span lang="en">${f.message}</span>
                    ${f.location ? html`<small class="muted">${f.location}</small>` : null}
                  </li>`
              )}
            </ul>
            ${more > 0 ? html`<p class="muted">${more} weitere sind nicht aufgeführt.</p>` : null}
          </details>`
        : null
    }
    ${ruleSets.length ? html`<p class="muted">Geprüft mit ${ruleSets.join(', ')}.</p>` : null}
    ${
      // FeRD asks applications that use its publication to say so.
      ruleSets.some((name) => name.startsWith('ZUGFeRD'))
        ? html`<p class="muted">
            Beruht auf der ZUGFeRD-Veröffentlichung des FeRD. Wiedergabe mit Erlaubnis von CEN und
            DIN.
          </p>`
        : null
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
    <${OfficialRules} invoice=${d} />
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
