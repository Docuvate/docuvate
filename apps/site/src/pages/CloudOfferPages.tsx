// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DeclarationForm } from '../components/DeclarationForm';
import { FaqItem } from '../components/FaqItem';
import {
  cloudOffer,
  DECLARATION_PATHS,
  LEGAL_TEXTS,
  type DeclarationKind,
  type LegalText,
} from '../content/cloudOffer';
import { PriceCards } from '../components/PriceCards';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';


function LegalShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="legal-page-shell">
      <div className="site-container legal-page">
        <h1 className="landing-section-title landing-section-title-wide legal-page-title">
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}

/** Headings, paragraphs and flat lists are all the legal texts use. */
function LegalMarkdown({ markdown }: { markdown: string }) {
  return markdown
    .trim()
    .split(/\n{2,}/)
    .map((block, i) => {
      if (block.startsWith('## ')) return <h2 key={i}>{block.slice(3)}</h2>;
      if (block.startsWith('- ')) {
        return (
          <ul key={i}>
            {block.split('\n').map((line) => (
              <li key={line}>
                <RichText text={line.slice(2)} />
              </li>
            ))}
          </ul>
        );
      }
      return (
        <p key={i}>
          <RichText text={block} />
        </p>
      );
    });
}

export function LegalTextPage({ text }: { text: LegalText }) {
  const { locale, localizePath } = useLocale();
  const c = cloudOffer[locale];
  const { path, markdown } = LEGAL_TEXTS[text];
  return (
    <LegalShell title={c.legal[text].title}>
      <div className="docs-prose legal-text">
        {locale === 'de' ? (
          <LegalMarkdown markdown={markdown} />
        ) : (
          <>
            <p>{c.legal[text].summary}</p>
            <p>
              {c.legal.germanText}{' '}
              <Link to={path} hrefLang="de">
                German text
              </Link>
            </p>
          </>
        )}
        {text === 'withdrawal' ? (
          <Link className="btn" to={localizePath(DECLARATION_PATHS.withdrawal)}>
            {c.links.withdraw}
          </Link>
        ) : null}
      </div>
    </LegalShell>
  );
}

export function DeclarationPage({ kind }: { kind: DeclarationKind }) {
  const { locale } = useLocale();
  const c = cloudOffer[locale].form[kind];
  return (
    <LegalShell title={c.title}>
      <p>{c.lead}</p>
      <DeclarationForm key={kind} kind={kind} />
    </LegalShell>
  );
}

export function PricesPage() {
  const { locale, localizePath } = useLocale();
  const c = cloudOffer[locale].prices;
  return (
    <div className="site-container schemas-page">
      <header className="schemas-hero">
        <p className="schemas-kicker">{c.kicker}</p>
        <h1>{c.title}</h1>
        <p className="schemas-lead">{c.lead}</p>
      </header>
      <PriceCards heading="h2" />
      <p className="schemas-note">
        {c.tax} {c.selfHosting}{' '}
        <Link to={localizePath('/docs/self-hosting')}>{c.selfHostingCta}</Link>
      </p>
      <section className="price-faq" aria-labelledby="price-faq">
        <h2 id="price-faq">{c.questions}</h2>
        {c.faq.map((item) => (
          <FaqItem key={item.question} question={item.question} answer={item.answer} />
        ))}
      </section>
    </div>
  );
}
