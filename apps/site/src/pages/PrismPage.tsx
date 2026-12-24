// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { DocsHeading } from '../components/DocsHeading';
import { DocsTocDesktop, DocsTocMobile } from '../components/DocsToc';
import { PrismExample } from '../components/PrismExample';
import { PrismNetwork, PrismRays } from '../components/PrismFigures';
import { PrismFormula } from '../components/PrismFormula';
import { PrismLogo } from '../components/PrismLogo';
import { prismDe } from '../content/prism/de';
import { prismEn } from '../content/prism/en';
import type { PrismBlock, PrismContent } from '../content/prism/types';
import { useLocale } from '../context/LocaleContext';
import { useDocsTocItems } from '../hooks/useDocsTocItems';

/** Numbers come from the stylesheet, so they stay out of links and the table of contents. */
function Caption({ kind, name, children }: { kind: string; name: string; children: ReactNode }) {
  return (
    <figcaption data-kind={kind}>
      <strong>{name}</strong> {children}
    </figcaption>
  );
}

function Block({ block, text }: { block: PrismBlock; text: PrismContent }) {
  if ('p' in block) return <p>{block.p}</p>;
  if ('h3' in block) {
    return (
      <DocsHeading as="h3" id={block.id}>
        {block.h3}
      </DocsHeading>
    );
  }
  if ('formula' in block) return <PrismFormula name={block.formula} label={block.label} />;
  if ('figure' in block) {
    return (
      <figure className="prism-figure">
        {block.figure === 'rays' ? (
          <PrismRays text={text.rays} />
        ) : block.figure === 'network' ? (
          <PrismNetwork text={text.network} />
        ) : (
          <PrismExample text={text.example} />
        )}
        <Caption kind="figure" name={text.figureName}>
          {block.caption}
        </Caption>
      </figure>
    );
  }
  if ('table' in block) {
    const { head, rows, numeric } = block.table;
    const align = (i: number) => (numeric.includes(i) ? 'prism-number' : undefined);
    return (
      <figure className="prism-figure">
        <Caption kind="table" name={text.tableName}>
          {block.caption}
        </Caption>
        <table className="prism-table">
          <thead>
            <tr>
              {head.map((cell, i) => (
                <th key={cell} scope="col" className={align(i)}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([first, ...rest]) => (
              <tr key={first}>
                <th scope="row">{first}</th>
                {rest.map((cell, i) => (
                  <td key={cell} className={align(i + 1)}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    );
  }
  if ('algorithm' in block) {
    return (
      <div className="prism-panel prism-algorithm">
        <p>
          <strong>{block.algorithm.title}</strong>
        </p>
        <ol>
          {block.algorithm.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </div>
    );
  }
  if ('references' in block) {
    return (
      <ol className="prism-references">
        {block.references.map((reference) => (
          <li key={reference}>{reference}</li>
        ))}
      </ol>
    );
  }
  return (
    <ul>
      {block.list.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** How the Prism model works, written like a paper. Only facts that the public repository shows. */
export function PrismPage() {
  const { locale } = useLocale();
  const text = locale === 'de' ? prismDe : prismEn;
  const articleRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const sections = useDocsTocItems(articleRef, pathname).filter((item) => item.level === 2);

  return (
    <div className="site-container docs-layout prism-page">
      <DocsTocDesktop items={sections} />
      <div className="docs-main">
        <DocsTocMobile items={sections} />
        <article ref={articleRef} className="docs-prose docs-article">
          <header className="docs-page-header">
            <PrismLogo />
            <h1 className="docs-page-title">{text.title}</h1>
            <p className="docs-page-lead">{text.lead}</p>
            <p className="prism-facts">
              <strong>{text.status}</strong>
              <span>
                {text.model} <code>prism-fusion-1</code>
              </span>
              <span>{text.date}</span>
            </p>
          </header>
          <section className="prism-panel" aria-labelledby="prism-abstract">
            <p id="prism-abstract">
              <strong>{text.abstractTitle}</strong>
            </p>
            <p>{text.abstract}</p>
          </section>
          {text.sections.map((section) => (
            <section key={section.id}>
              <DocsHeading as="h2" id={section.id}>
                {section.heading}
              </DocsHeading>
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} text={text} />
              ))}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
