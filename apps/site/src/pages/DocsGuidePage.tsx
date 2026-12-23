// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AppShot } from '../components/AppShot';
import { DocsCallout } from '../components/DocsCallout';
import { DocsCards } from '../components/DocsCards';
import { DocsPageLayout } from '../components/DocsPageLayout';
import { DocsFigure } from '../components/DocsFigure';
import { DocsHeading } from '../components/DocsHeading';
import { DocsPageHeader } from '../components/DocsPageHeader';
import { getDocsExtended } from '../content/docsExtended';
import { useLocale } from '../context/LocaleContext';
import type { DocsGuideKey } from '../lib/docsGuides';
import { RichText } from '../lib/richText';

/** A written docs page. All its text comes from the content files of the current language. */
export function DocsGuidePage({ guide }: { guide: DocsGuideKey }) {
  const { locale } = useLocale();
  const page = getDocsExtended(locale)[guide];
  return (
    <DocsPageLayout>
      <DocsPageHeader title={page.title} lead={page.lead} />
      {page.ownerPlaceholder ? (
        <section className="docs-owner-placeholder" aria-label={page.ownerPlaceholder.heading}>
          <DocsHeading as="h2" id="owner-placeholder">
            {page.ownerPlaceholder.heading}
          </DocsHeading>
          <p className="docs-owner-placeholder-body">{page.ownerPlaceholder.body}</p>
        </section>
      ) : null}
      {page.sections.map((section) => (
        <section key={section.id}>
          <DocsHeading as="h2" id={section.id}>
            {section.heading}
          </DocsHeading>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>
              <RichText text={paragraph} />
            </p>
          ))}
          {section.steps?.length ? (
            <ol className="docs-steps">
              {section.steps.map((step, i) => (
                <li key={step.title}>
                  <span className="docs-step-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="docs-step-body">
                    <strong>{step.title}</strong>
                    <p>
                      <RichText text={step.body} />
                    </p>
                    {step.code ? (
                      <pre className="docs-step-code">
                        <code>{step.code}</code>
                      </pre>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
          {section.code ? (
            <pre className="docs-step-code">
              <code>{section.code}</code>
            </pre>
          ) : null}
          {section.vars?.length ? (
            <div className="env-table-wrap">
              <table className="env-table">
                <thead>
                  <tr>
                    <th scope="col">Variable</th>
                    <th scope="col">{locale === 'de' ? 'Bedeutung' : 'Description'}</th>
                  </tr>
                </thead>
                <tbody>
                  {section.vars.map((v) => (
                    <tr key={v.name}>
                      <td>
                        <code>{v.name}</code>
                      </td>
                      <td>{v.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {section.cards ? <DocsCards /> : null}
          {section.figure ? (
            <DocsFigure kind={section.figure.kind} caption={section.figure.caption} />
          ) : null}
          {section.shot ? (
            <AppShot
              name={section.shot.name}
              height={section.shot.height}
              phoneHeight={section.shot.phoneHeight}
              text={section.shot}
            />
          ) : null}
          {section.bullets?.length ? (
            <ul>
              {section.bullets.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          ) : null}
          {section.callout ? (
            <DocsCallout variant={section.callout.variant}>
              <RichText text={section.callout.text} />
            </DocsCallout>
          ) : null}
        </section>
      ))}
    </DocsPageLayout>
  );
}
