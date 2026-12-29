// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { getDocsExtended } from '../content/docsExtended';
import { useLocale } from '../context/LocaleContext';
import { compareDataset, comparisonsRootPath, type ComparePageData } from '../lib/compareData';
import { sourceIdsFromRows } from '../lib/compareSourceIds';
import { CompareCriteriaTable } from './CompareCriteriaTable';
import { CompareHighlightsTable } from './CompareHighlightsTable';
import { CompareReferencesList } from './CompareReferencesList';

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="trust-card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const list = (items: string[]) => (
  <ul>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

/** A comparison for people deciding what to buy: full width, without the frame of the docs. */
export function CompareSalesPage({ page, cta }: { page: ComparePageData; cta: ReactNode }) {
  const { locale, localizePath } = useLocale();
  const de = locale === 'de';
  const ui = getDocsExtended(locale).comparisons;
  const data = compareDataset(locale);
  const highlights = page.highlights ?? [];

  return (
    <div className="site-container schemas-page trust-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{de ? 'Vergleich' : 'Comparison'}</p>
        <h1>{page.title}</h1>
        <p className="schemas-lead">{page.lead}</p>
        <div className="schemas-actions">
          {cta}
          <Link className="btn lg" to={localizePath(comparisonsRootPath(locale))}>
            {de ? 'Alle Vergleiche' : 'All comparisons'}
          </Link>
        </div>
        <p className="schemas-note">
          {de ? 'Daten abgerufen am' : 'Data retrieved on'} {page.stand ?? data.stand}
        </p>
      </header>
      <div className="trust-grid compare-pair">
        <Card title={ui.chooseUsLabel}>
          <p>{page.chooseUs}</p>
        </Card>
        <Card title={ui.chooseThemLabel(page.competitorName)}>
          <p>{page.chooseThem}</p>
        </Card>
      </div>
      <h2>{de ? 'Auf einen Blick' : 'At a glance'}</h2>
      <CompareHighlightsTable otherLabel={page.competitorName} rows={highlights} />
      <div className="trust-grid compare-pair">
        <Card title={ui.docuvateStrengthsTitle}>{list(page.docuvateStrengths)}</Card>
        <Card title={ui.competitorStrengthsTitle(page.competitorName)}>
          {list(page.competitorStrengths)}
        </Card>
      </div>
      <h2>{ui.migrationTitle}</h2>
      <p>{page.migration}</p>
      <h2>{de ? 'Vergleich nach Kriterien' : 'Comparison by criteria'}</h2>
      <CompareCriteriaTable
        legend={data.legend}
        docuvateLabel="Docuvate"
        otherLabel={page.competitorName}
        rows={page.rows}
      />
      <CompareReferencesList sourceIds={sourceIdsFromRows([...page.rows, ...highlights])} />
      <p>{ui.correctionNote}</p>
      <section className="docs-compare-cta-band" aria-labelledby="compare-cta-heading">
        <h2 id="compare-cta-heading">{ui.waitlistHeading}</h2>
        <p>{ui.waitlistBody}</p>
        {cta}
      </section>
    </div>
  );
}
