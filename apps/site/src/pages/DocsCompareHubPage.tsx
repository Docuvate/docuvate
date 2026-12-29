// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link } from 'react-router-dom';
import { CompareHubTable } from '../components/CompareHubTable';
import { DocsHeading } from '../components/DocsHeading';
import { useLocale } from '../context/LocaleContext';
import { HUB_COMMERCIAL, HUB_OPEN_SOURCE } from '../lib/compareHub';
import { comparisonsDetailPath, comparisonsHubPath } from '../lib/compareData';

/** Overview of all comparisons, with one table for commercial and one for open-source software. */
export function DocsCompareHubPage() {
  const { locale, localizePath } = useLocale();
  const de = locale === 'de';
  const title = de ? 'Docuvate im Vergleich' : 'Docuvate compared';
  const lead = de
    ? 'Was Docuvate kann, was andere besser können und wofür sich welches Programm eignet. Jede Zelle nennt ihre Quelle beim Hersteller. Was wir dort nicht finden, steht als „Nicht belegt“.'
    : 'What Docuvate does, what others do better, and which software suits which purpose. Every cell names its source with the vendor. What we could not find is marked “Not verified”.';

  return (
    <div className="site-container schemas-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{de ? 'Vergleich' : 'Comparison'}</p>
        <h1>{title}</h1>
        <p className="schemas-lead">{lead}</p>
      </header>
      <DocsHeading as="h2" id="kommerziell">
        {HUB_COMMERCIAL.title[locale]}
      </DocsHeading>
      <p>{HUB_COMMERCIAL.lead[locale]}</p>
      <CompareHubTable table={HUB_COMMERCIAL} locale={locale} />
      <DocsHeading as="h2" id="open-source">
        {HUB_OPEN_SOURCE.title[locale]}
      </DocsHeading>
      <p>{HUB_OPEN_SOURCE.lead[locale]}</p>
      <CompareHubTable table={HUB_OPEN_SOURCE} locale={locale} />
      <DocsHeading as="h2" id="einzelvergleiche">
        {de ? 'Einzelvergleiche' : 'Individual comparisons'}
      </DocsHeading>
      <ul className="compare-link-list">
        <li>
          <Link to={localizePath(comparisonsDetailPath(locale, 'docuware'))}>
            {de ? 'Docuvate und DocuWare' : 'Docuvate and DocuWare'}
          </Link>
        </li>
        <li>
          <Link to={localizePath(comparisonsDetailPath(locale, 'paperless-ngx'))}>
            {de ? 'Docuvate und Paperless-ngx' : 'Docuvate and Paperless-ngx'}
          </Link>
        </li>
      </ul>
      <p>
        <Link to={localizePath(comparisonsHubPath(locale))}>
          {de ? 'Kriterien und Methodik' : 'Criteria and methodology'}
        </Link>
      </p>
    </div>
  );
}
