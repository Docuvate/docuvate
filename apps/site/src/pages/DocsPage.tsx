// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ArrowRight,
  CircleCheck,
  Cloud,
  FileText,
  FolderTree,
  ListChecks,
  Plug,
  Server,
  Tags,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocsCards } from '../components/DocsCards';
import { DocsPageLayout } from '../components/DocsPageLayout';
import { DocsHeading } from '../components/DocsHeading';
import { DocsPageHeader } from '../components/DocsPageHeader';
import type { DocsConceptIcon } from '../content/types';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';
import { slugifyHeading } from '../lib/slugify';

const CONCEPT_ICONS: Record<DocsConceptIcon, LucideIcon> = {
  file: FileText,
  schema: ListChecks,
  review: CircleCheck,
  tag: Tags,
  folder: FolderTree,
  plug: Plug,
};

export function DocsPage() {
  const { content, locale, localizePath } = useLocale();
  const { docs } = content;

  return (
    <DocsPageLayout>
      <DocsPageHeader title={docs.intro.heading} lead={docs.intro.lead} />

      <div className="docs-paths">
        {docs.paths.map((p) => (
          <Link key={p.kind} to={localizePath(p.href)} className={`docs-path docs-path-${p.kind}`}>
            <span className="docs-path-icon" aria-hidden="true">
              {p.kind === 'cloud' ? <Cloud size={20} /> : <Server size={20} />}
            </span>
            <strong>{p.title}</strong>
            <span>{p.body}</span>
            <em>
              {p.cta} <ArrowRight size={15} aria-hidden="true" />
            </em>
          </Link>
        ))}
      </div>

      <DocsHeading as="h2" id="quickstart">
        {docs.quickstart.heading}
      </DocsHeading>
      <p>{docs.quickstart.lead}</p>
      <ol className="docs-steps">
        {docs.quickstart.steps.map((step, i) => (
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

      <DocsHeading as="h2" id="concepts">
        {docs.concepts.heading}
      </DocsHeading>
      <p>{docs.concepts.lead}</p>
      <div className="docs-concepts">
        {docs.concepts.items.map((item) => {
          const Icon = CONCEPT_ICONS[item.icon];
          return (
            <section key={item.title} className="docs-concept">
              <span className="docs-card-icon" aria-hidden="true">
                <Icon size={18} strokeWidth={1.8} />
              </span>
              <DocsHeading as="h3" id={slugifyHeading(item.title)}>
                {item.title}
              </DocsHeading>
              <p>
                <RichText text={item.body} />
              </p>
            </section>
          );
        })}
      </div>

      <DocsHeading as="h2" id="topics">
        {docs.topicsHeading}
      </DocsHeading>
      <DocsCards />

      <DocsHeading as="h2" id="self-hosting">
        {docs.selfHosting.heading}
      </DocsHeading>
      <p>
        <RichText text={docs.selfHosting.intro} />
      </p>
      {docs.selfHosting.envGroups.map((group) => (
        <section key={group.title}>
          <DocsHeading as="h3" id={slugifyHeading(group.title)}>
            {group.title}
          </DocsHeading>
          <div className="env-table-wrap">
            <table className="env-table">
              <thead>
                <tr>
                  <th scope="col">Variable</th>
                  <th scope="col">{locale === 'de' ? 'Bedeutung' : 'Description'}</th>
                </tr>
              </thead>
              <tbody>
                {group.vars.map((v) => (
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
        </section>
      ))}
    </DocsPageLayout>
  );
}
