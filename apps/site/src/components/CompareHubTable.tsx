// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { HubStatus, HubTable } from '../lib/compareHub';
import { HUB_SOURCES } from '../lib/compareHub';
import type { SiteLocale } from '../lib/routes';

const SYMBOL: Record<HubStatus, string> = { y: '✅', p: '🟡', n: '❌', u: '❔' };
const LABEL: Record<SiteLocale, Record<HubStatus, string>> = {
  de: { y: 'Ja', p: 'Teilweise', n: 'Nein', u: 'Nicht belegt' },
  en: { y: 'Yes', p: 'Partly', n: 'No', u: 'Not verified' },
};

type CompareHubTableProps = { table: HubTable; locale: SiteLocale };

/** One table per group: the Docuvate column is shaded, every cell carries its source numbers. */
export function CompareHubTable({ table, locale }: CompareHubTableProps) {
  const [docuvate, ...others] = table.columns;
  const usedSources = [
    ...new Set(table.rows.flatMap((row) => row.cells.flatMap((cell) => cell.src))),
  ].sort((a, b) => a - b);

  return (
    <div className="compare-table-block">
      <p className="compare-stand">{table.date[locale]}</p>
      <div className="compare-table-wrap compare-hub-wrap">
        <table className="compare-table compare-hub">
          <thead>
            <tr>
              <th scope="col">{locale === 'de' ? 'Thema' : 'Topic'}</th>
              <th scope="col" className="compare-hub-own">
                {docuvate}
              </th>
              {others.map((name) => (
                <th scope="col" key={name}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.topic.de}>
                <th scope="row">{row.topic[locale]}</th>
                {row.cells.map((cell, index) => (
                  <td key={index} className={index === 0 ? 'compare-hub-own' : undefined}>
                    {cell.s && (
                      <span className="compare-hub-status">
                        <span aria-hidden="true">{SYMBOL[cell.s]}</span>{' '}
                        <strong>{LABEL[locale][cell.s]}</strong>
                      </span>
                    )}
                    {(!cell.s || cell[locale] !== LABEL[locale][cell.s]) && (
                      <span className="compare-hub-text">{cell[locale]}</span>
                    )}
                    {cell.src.map((n, i) => (
                      <sup key={n}>
                        {i > 0 && ', '}
                        <a href={`#compare-source-${n}`}>{n}</a>
                      </sup>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ol className="compare-references-list compare-hub-sources">
        {usedSources.map((n) => {
          const source = HUB_SOURCES[n - 1];
          return source ? (
            <li key={n} id={`compare-source-${n}`} value={n}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
              </a>
            </li>
          ) : null;
        })}
      </ol>
    </div>
  );
}
