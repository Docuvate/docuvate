// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ArrowRight,
  Braces,
  Check,
  CircleCheck,
  Cpu,
  FileSearch,
  Inbox,
  ListChecks,
  LogIn,
  Mail,
  Printer,
  ScanText,
  ShieldCheck,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FaqItem } from '../components/FaqItem';
import { useLocale } from '../context/LocaleContext';
import type { LandingContent, LandingIcon } from '../content/types';
import '../styles/landing.css';

const GITHUB_URL = 'https://github.com/Docuvate/docuvate';
const APP_URL = 'https://app.docuvate.de/';

const ICONS: Record<LandingIcon, LucideIcon> = {
  inbox: Inbox,
  scan: ScanText,
  check: CircleCheck,
  evidence: FileSearch,
  shield: ShieldCheck,
  cpu: Cpu,
  schema: ListChecks,
  table: Table2,
  api: Braces,
  users: Users,
};

const LOGOS: Record<string, string> = {
  amazon_s3: '/plugin-logos/amazons3.svg',
  paperless: '/plugin-logos/paperlessngx.svg',
  home_assistant: '/plugin-logos/homeassistant.svg',
  gmail: '/plugin-logos/gmail.svg',
  outlook: '/plugin-logos/microsoftoutlook.svg',
};

function CardIcon({ icon }: { icon: LandingIcon }) {
  const Icon = ICONS[icon];
  return (
    <span className="lp-icon" aria-hidden="true">
      <Icon size={20} strokeWidth={1.8} />
    </span>
  );
}

function IntegrationMark({ id }: { id: string }) {
  const logo = LOGOS[id];
  if (logo) return <img src={logo} alt="" width={28} height={28} />;
  const Icon = id === 'sftp' ? Printer : Mail;
  return <Icon size={24} strokeWidth={1.8} aria-hidden="true" />;
}

function Mascot({ className, eager = false }: { className: string; eager?: boolean }) {
  return (
    <picture className={className}>
      <source
        type="image/avif"
        srcSet="/mascot/mascot-base-480.avif 480w, /mascot/mascot-base-960.avif 960w"
        sizes="240px"
      />
      <img
        src="/mascot/mascot-base-480.webp"
        srcSet="/mascot/mascot-base-480.webp 480w, /mascot/mascot-base-960.webp 960w"
        sizes="240px"
        width={480}
        height={480}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    </picture>
  );
}

/** Illustration (not a screenshot): a page with field regions and the review panel, in the editor's colours. */
function HeroDemo({ demo }: { demo: LandingContent['demo'] }) {
  return (
    <figure className="lp-demo">
      <figcaption className="sr-only">{demo.caption}</figcaption>
      <div className="lp-demo-window" aria-hidden="true">
        <div className="lp-demo-bar">
          <span />
          <span />
          <span />
          <em>{demo.docTitle}.pdf</em>
        </div>
        <div className="lp-demo-body">
          <div className="lp-demo-page">
            <div className="lp-demo-letterhead" />
            <p className="lp-demo-line lp-region lp-region-a">{demo.docLines[0]}</p>
            <p className="lp-demo-line lp-region lp-region-b">{demo.docLines[1]}</p>
            <div className="lp-demo-text">
              <i />
              <i />
              <i />
            </div>
            <div className="lp-demo-table">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <p className="lp-demo-line lp-demo-sub">{demo.docLines[2]}</p>
            <p className="lp-demo-line lp-region lp-region-c">{demo.docLines[3]}</p>
          </div>
          <div className="lp-demo-panel">
            <div className="lp-demo-panel-head">
              <strong>{demo.panelTitle}</strong>
              <small>{demo.schema}</small>
            </div>
            {demo.fields.map((f, i) => (
              <div key={f.label} className={`lp-field lp-field-${i} lp-field-${f.state}`}>
                <small>{f.label}</small>
                <span>{f.value}</span>
                <b>
                  {f.state === 'confirmed' ? <Check size={12} strokeWidth={2.5} /> : null}
                  {f.state === 'confirmed' ? demo.confirmed : demo.review}
                </b>
                <em>{demo.evidence}</em>
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

export function LandingPage() {
  const { content, localizePath } = useLocale();
  const l = content.landing;
  const mailto = `mailto:${content.footer.contactEmail}?subject=${encodeURIComponent(l.beta.mailSubject)}&body=${encodeURIComponent(l.beta.mailBody)}`;
  const betaAnchor = localizePath('/#beta');

  return (
    <div className="landing-page lp">
      <section className="lp-hero" aria-labelledby="landing-hero-title">
        <div className="lp-container lp-hero-grid">
          <div className="lp-hero-copy">
            <p className="lp-badge">
              <span className="lp-badge-dot" aria-hidden="true" />
              {l.hero.badge}
            </p>
            <h1 id="landing-hero-title" className="landing-hero-title lp-title">
              {l.hero.titleLine1} <span>{l.hero.titleAccent}</span>
            </h1>
            <p className="lp-lead">{l.hero.lead}</p>
            <div className="lp-actions">
              <Link className="btn btn-primary btn-lg landing-btn-primary" to={betaAnchor}>
                {l.hero.primaryCta}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link className="btn btn-secondary btn-lg" to={localizePath('/#how')}>
                {l.hero.secondaryCta}
              </Link>
            </div>
            <a className="lp-signin" href={APP_URL}>
              <LogIn size={16} aria-hidden="true" />
              {l.hero.signIn}
            </a>
            <ul className="lp-facts">
              {l.hero.facts.map((f) => (
                <li key={f}>
                  <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-hero-visual">
            <HeroDemo demo={l.demo} />
            <Mascot className="lp-mascot-hero" eager />
          </div>
        </div>
      </section>

      <section id="how" className="lp-section" aria-labelledby="how-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.flow.kicker}</p>
            <h2 id="how-heading">{l.flow.heading}</h2>
            <p>{l.flow.lead}</p>
          </header>
          <ol className="lp-steps">
            {l.flow.steps.map((s, i) => (
              <li key={s.title} className="lp-step">
                <span className="lp-step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <CardIcon icon={s.icon} />
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="features" className="lp-section lp-tint" aria-labelledby="features-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.principles.kicker}</p>
            <h2 id="features-heading">{l.principles.heading}</h2>
            <p>{l.principles.lead}</p>
          </header>
          <div className="lp-cards">
            {l.principles.cards.map((c) => (
              <article key={c.title} className="lp-card">
                <CardIcon icon={c.icon} />
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="integrations-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.integrations.kicker}</p>
            <h2 id="integrations-heading">{l.integrations.heading}</h2>
            <p>{l.integrations.lead}</p>
          </header>
          <ul className="lp-integrations">
            {l.integrations.items.map((it) => (
              <li key={it.id}>
                <span className="lp-int-mark">
                  <IntegrationMark id={it.id} />
                </span>
                <span>
                  <strong>{it.name}</strong>
                  <small>{it.description}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="lp-section lp-tint" aria-labelledby="editions-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.editions.kicker}</p>
            <h2 id="editions-heading">{l.editions.heading}</h2>
            <p>{l.editions.lead}</p>
          </header>
          <div className="lp-editions">
            <article className="lp-edition lp-edition-featured">
              <p className="lp-edition-tag">{l.editions.beta.tag}</p>
              <h3>{l.editions.beta.title}</h3>
              <ul>
                {l.editions.beta.points.map((p) => (
                  <li key={p}>
                    <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <Link className="btn btn-primary landing-btn-primary" to={betaAnchor}>
                {l.editions.beta.cta}
              </Link>
            </article>
            <article className="lp-edition">
              <p className="lp-edition-tag">{l.editions.community.tag}</p>
              <h3>{l.editions.community.title}</h3>
              <ul>
                {l.editions.community.points.map((p) => (
                  <li key={p}>
                    <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="lp-edition-actions">
                <Link className="btn btn-secondary" to={localizePath('/docs#quickstart')}>
                  {l.editions.community.cta}
                </Link>
                <a className="lp-textlink" href={GITHUB_URL} target="_blank" rel="noreferrer">
                  {l.editions.community.secondary}
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="faq-heading">
        <div className="lp-container lp-narrow">
          <h2 id="faq-heading" className="lp-faq-heading">
            {l.faq.heading}
          </h2>
          <div className="lp-faq">
            {l.faq.items.map((item) => (
              <FaqItem key={item.question} question={item.question} answer={item.answer} />
            ))}
          </div>
        </div>
      </section>

      <section id="beta" className="lp-beta" aria-labelledby="beta-heading">
        <div className="lp-container lp-beta-inner">
          <Mascot className="lp-mascot-cta" />
          <div className="lp-beta-copy">
            <h2 id="beta-heading">{l.beta.heading}</h2>
            <p>{l.beta.body}</p>
            <div className="lp-actions">
              <a className="btn btn-primary btn-lg landing-btn-primary" href={mailto}>
                <Mail size={18} aria-hidden="true" />
                {l.beta.cta}
              </a>
            </div>
            <p className="lp-beta-note">{l.beta.note}</p>
            <p className="lp-beta-signin">
              {l.beta.signInPrompt} <a href={APP_URL}>{l.beta.signIn}</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
