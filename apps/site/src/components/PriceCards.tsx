// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link } from 'react-router-dom';
import { cloudOffer } from '../content/cloudOffer';
import { useLocale } from '../context/LocaleContext';
import { SIGN_UP_URL } from '../lib/appUrl';
import { track } from '../lib/stats';

/** The three plans of Docuvate Cloud. `heading`: the level that fits under the headline of the page. */
export function PriceCards({ heading: Heading }: { heading: 'h2' | 'h3' }) {
  const { locale, localizePath } = useLocale();
  const c = cloudOffer[locale].prices;
  return (
      <div className="price-grid">
        {c.plans.map((plan, i) => (
          <section key={plan.name} className="trust-card price-card" aria-labelledby={`plan-${i}`}>
            <Heading id={`plan-${i}`}>{plan.name}</Heading>
            <p className="price-amount">
              <strong>{plan.price}</strong> {c.month}
            </p>
            <p className="price-documents">
              <strong>{plan.documents}</strong> {c.documents}
            </p>
            <p>{plan.text}</p>
            <ul>
              {plan.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {i === 0 ? (
              <a className="btn lg primary" href={SIGN_UP_URL} onClick={() => track('signup_click')}>
                {plan.cta}
              </a>
            ) : (
              <Link className="btn lg" to={localizePath('/#beta')}>
                {plan.cta}
              </Link>
            )}
          </section>
        ))}
      </div>
  );
}
