// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DocsCallout } from '../components/DocsCallout';
import { DocsPageLayout } from '../components/DocsPageLayout';
import { DocsFigure } from '../components/DocsFigure';
import { DocsHeading } from '../components/DocsHeading';
import { DocsPageHeader } from '../components/DocsPageHeader';
import type { DocGuidePage } from '../content/docs-extended/types';
import { RichText } from '../lib/richText';

type DocsGuidePageProps = {
  page: DocGuidePage;
};

export function DocsGuidePageView({ page }: DocsGuidePageProps) {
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
          {section.figure ? (
            <DocsFigure kind={section.figure.kind} caption={section.figure.caption} />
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
