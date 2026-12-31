// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ArrowRight, Mail, Rocket } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DocsCallout } from '../components/DocsCallout';
import { DocsCards } from '../components/DocsCards';
import { DocsHeading } from '../components/DocsHeading';
import { DocsPageHeader } from '../components/DocsPageHeader';
import { DocsPageLayout } from '../components/DocsPageLayout';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';

/** Sections that used to be on this page and may be bookmarked, as [German, English]. */
const MOVED_SECTIONS: Record<string, readonly [string, string]> = {
  '#quickstart': ['/docs/self-hosting#quickstart', '/docs/self-hosting#quickstart'],
  '#self-hosting': ['/docs/konfiguration', '/docs/configuration'],
  '#concepts': ['/docs/konzepte', '/docs/concepts'],
};

/** Start page of the docs for people who use Docuvate Cloud. */
export function DocsPage() {
  const { content, locale, localizePath } = useLocale();
  const { docs } = content;
  const { hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const moved = MOVED_SECTIONS[hash];
    if (moved) navigate(localizePath(moved[locale === 'de' ? 0 : 1]), { replace: true });
  }, [hash, locale, localizePath, navigate]);

  return (
    <DocsPageLayout>
      <DocsPageHeader title={docs.intro.heading} lead={docs.intro.lead} />

      <div className="docs-paths">
        {docs.paths.map((p) => (
          <Link
            key={p.kind}
            to={p.href.startsWith('https://') ? p.href : localizePath(p.href)}
            className={`docs-path docs-path-${p.kind}`}
          >
            <span className="docs-path-icon" aria-hidden="true">
              {p.kind === 'start' ? <Rocket size={20} /> : <Mail size={20} />}
            </span>
            <strong>{p.title}</strong>
            <span>{p.body}</span>
            <em>
              {p.cta} <ArrowRight size={15} aria-hidden="true" />
            </em>
          </Link>
        ))}
      </div>

      <DocsHeading as="h2" id="flow">
        {docs.flow.heading}
      </DocsHeading>
      <ol className="docs-steps">
        {docs.flow.steps.map((step, i) => (
          <li key={step.title}>
            <span className="docs-step-num" aria-hidden="true">
              {i + 1}
            </span>
            <div className="docs-step-body">
              <strong>{step.title}</strong>
              <p>
                <RichText text={step.body} />
              </p>
            </div>
          </li>
        ))}
      </ol>

      <DocsHeading as="h2" id="topics">
        {docs.topicsHeading}
      </DocsHeading>
      <DocsCards />

      <DocsCallout variant="info">
        <RichText text={docs.technicalNote} />
      </DocsCallout>
    </DocsPageLayout>
  );
}
