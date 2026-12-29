// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ArrowRight,
  BellRing,
  Braces,
  Check,
  CircleCheck,
  Cpu,
  FileSearch,
  FileText,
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
import { AppShot } from '../components/AppShot';
import { HeroDemo } from '../components/HeroDemo';
import { WaitlistForm } from '../components/WaitlistForm';
import { useLocale } from '../context/LocaleContext';
import type { LandingContent, LandingIcon } from '../content/types';
import { comparisonsDetailPath } from '../lib/compareData';
import '../styles/landing.css';

const GITHUB_URL = 'https://github.com/Docuvate/docuvate';
const APP_URL = 'https://app.docuvate.de/';

type FlowExample = LandingContent['flow']['example'];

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

/** What the step looks like for one invoice; the text beside it says the same in words. */
function StepExample({ step, example: x }: { step: number; example: FlowExample }) {
  return (
    <div className="lp-step-example" aria-hidden="true">
      {step === 0 ? (
        <p className="lp-step-row">
          <FileText size={20} strokeWidth={1.8} />
          <span>
            <strong>{x.file}</strong>
            <small>
              <Mail size={13} /> {x.source}
            </small>
          </span>
        </p>
      ) : null}
      {step === 1 ? (
        <dl>
          <div>
            <dt>{x.amount[0]}</dt>
            <dd>
              {x.amount[1]} <Check size={14} strokeWidth={3} />
            </dd>
          </div>
          <div className="is-open">
            <dt>
              {x.due[0]} <small>{x.ask}</small>
            </dt>
            <dd>{x.due[1]}</dd>
          </div>
        </dl>
      ) : null}
      {step === 2 ? (
        <p className="lp-step-row">
          <span className="lp-step-day">
            <strong>{x.day}</strong>
            {x.month}
          </span>
          <span>
            <strong>{x.title}</strong>
            <small>
              <BellRing size={13} /> {x.remind}
            </small>
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function LandingPage() {
  const { content, locale, localizePath } = useLocale();
  const l = content.landing;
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
              <Link className="btn primary lg" to={betaAnchor}>
                {l.hero.primaryCta}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link className="btn lg" to={localizePath('/#how')}>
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
          <HeroDemo demo={l.demo} locale={locale === 'en' ? 'en' : 'de'} betaPath={betaAnchor}>
            <Mascot className="lp-mascot-hero" eager />
          </HeroDemo>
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
                <StepExample step={i} example={l.flow.example} />
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lp-night" aria-labelledby="timeline-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <h2 id="timeline-heading">{l.timeline.heading}</h2>
            <p>{l.timeline.lead}</p>
          </header>
          <AppShot name="overview" height={566} text={l.timeline} />
        </div>
      </section>

      <section className="lp-section lp-tint" aria-labelledby="integrations-heading">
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

      <section className="lp-section lp-trades" aria-labelledby="trades-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.trades.kicker}</p>
            <h2 id="trades-heading">{l.trades.heading}</h2>
            <p>{l.trades.lead}</p>
          </header>
          <AppShot name="cases" height={503} phoneHeight={815} text={l.trades} />
          <Link
            className="lp-textlink lp-vision-link"
            to={localizePath(locale === 'de' ? '/docs/vorgaenge' : '/docs/cases')}
          >
            {l.trades.cta}
          </Link>
        </div>
      </section>

      <section className="lp-section lp-tint" aria-labelledby="compare-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.compare.kicker}</p>
            <h2 id="compare-heading">{l.compare.heading}</h2>
            <p>{l.compare.lead}</p>
          </header>
          <Link className="btn lg" to={localizePath(comparisonsDetailPath(locale, 'docuware'))}>
            {l.compare.cta}
          </Link>
        </div>
      </section>

      <section id="features" className="lp-section" aria-labelledby="features-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.principles.kicker}</p>
            <h2 id="features-heading">{l.principles.heading}</h2>
            <p>{l.principles.lead}</p>
          </header>
          <div className="lp-evidence">
            <AppShot name="contract" height={679} text={l.principles} />
            <ul>
              {l.principles.cards.map((c) => (
                <li key={c.title}>
                  <CardIcon icon={c.icon} />
                  <div>
                    <h3>{c.title}</h3>
                    <p>{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="vision-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{l.vision.kicker}</p>
            <h2 id="vision-heading">{l.vision.heading}</h2>
            <p>{l.vision.lead}</p>
          </header>
          <div className="lp-cards">
            {l.vision.cards.map((c) => (
              <article key={c.title} className="lp-card">
                <CardIcon icon={c.icon} />
                <p className="lp-card-tag">{c.tag}</p>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </article>
            ))}
          </div>
          <Link
            className="lp-textlink lp-vision-link"
            to={localizePath(locale === 'de' ? '/docs/ausblick' : '/docs/outlook')}
          >
            {l.vision.cta}
          </Link>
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
              <p className="badge acc">{l.editions.beta.tag}</p>
              <h3>{l.editions.beta.title}</h3>
              <ul>
                {l.editions.beta.points.map((p) => (
                  <li key={p}>
                    <Check size={16} strokeWidth={2.4} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
              <Link className="btn primary lg" to={betaAnchor}>
                {l.editions.beta.cta}
              </Link>
            </article>
            <article className="lp-edition">
              <p className="badge acc">{l.editions.community.tag}</p>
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
                <Link className="btn lg" to={localizePath('/docs/self-hosting#quickstart')}>
                  {l.editions.community.cta}
                </Link>
                <a className="lp-textlink" href={GITHUB_URL} target="_blank" rel="noreferrer">
                  {l.editions.community.secondary}
                </a>
              </div>
            </article>
          </div>
          <Link className="lp-textlink lp-vision-link" to={localizePath('/vertrauen')}>
            {l.editions.trustCta}
          </Link>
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
            <WaitlistForm
              form={l.beta.form}
              locale={locale === 'en' ? 'en' : 'de'}
              privacyPath={localizePath('/datenschutz')}
            />
            <p className="lp-beta-signin">
              {l.beta.signInPrompt} <a href={APP_URL}>{l.beta.signIn}</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
