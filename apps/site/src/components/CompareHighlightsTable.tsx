// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CompareHighlight } from '../lib/compareData';
import { useLocale } from '../context/LocaleContext';
import { CompareSourceText } from './CompareSourceText';

type CompareHighlightsTableProps = { otherLabel: string; rows: CompareHighlight[] };

/** The few points that decide, before the full list of criteria. */
export function CompareHighlightsTable({ otherLabel, rows }: CompareHighlightsTableProps) {
  const { locale } = useLocale();
  return (
    <div className="compare-table-wrap">
      <table className="compare-table compare-highlights">
        <thead>
          <tr>
            <th scope="col">{locale === 'de' ? 'Thema' : 'Topic'}</th>
            <th scope="col">Docuvate</th>
            <th scope="col">{otherLabel}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.topic}>
              <th scope="row">{row.topic}</th>
              <td>
                <CompareSourceText text={row.docuvate.text} sources={row.docuvate.sources} />
              </td>
              <td>
                <CompareSourceText text={row.other.text} sources={row.other.sources} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
