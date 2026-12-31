// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { APP_URL, SIGN_UP_URL } from '../lib/appUrl';
import { track } from '../lib/stats';
import { useEffect } from 'react';
import {
  ArrowRight,
  BellRing,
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
import { AppShot } from '../components/AppShot';
import { HeroDemo, Month } from '../components/HeroDemo';
import { WaitlistForm } from '../components/WaitlistForm';
import { PriceCards } from '../components/PriceCards';
import { cloudOffer } from '../content/cloudOffer';
import { useLocale } from '../context/LocaleContext';
import type { LandingContent, LandingIcon } from '../content/types';
import { comparisonsDetailPath } from '../lib/compareData';
import '../styles/landing.css';

const GITHUB_URL = 'https://github.com/Docuvate/docuvate';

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

const STEP_DUE = new Date('2027-01-08T00:00:00Z');

/** One invoice on its way through the steps; the text below says the same in words. */
function StepStage({
  step,
  example: x,
  locale,
}: {
  step: number;
  example: FlowExample;
  locale: string;
}) {
  return (
    <div className={`lp-stage is-${step + 1}`} aria-hidden="true">
      {step < 2 ? (
        <div className="lp-stage-paper">
          <strong>{x.from}</strong>
          <b>{x.title}</b>
          <dl>
            {x.rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            <div className="is-total">
              <dt>{x.amount[0]}</dt>
              <dd>{step === 1 ? <mark>{x.amount[1]}</mark> : x.amount[1]}</dd>
            </div>
            <div>
              <dt>{x.due[0]}</dt>
              <dd>{step === 1 ? <mark className="is-asked">{x.due[1]}</mark> : x.due[1]}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="lp-stage-month">
          <strong>{x.month}</strong>
          <Month day={STEP_DUE} locale={locale === 'en' ? 'en-GB' : 'de-DE'} />
        </div>
      )}
      <div className="lp-stage-card">
        {step === 0 ? (
          <>
            <Mail size={20} strokeWidth={1.8} />
            <strong>{x.source}</strong>
          </>
        ) : null}
        {step === 1 ? (
          <>
            <span>
              <small>{x.ask}</small>
              <strong>{x.due[1]}</strong>
            </span>
            <span className="lp-stage-ok">
              <Check size={14} strokeWidth={3} />
              {x.confirmed}
            </span>
          </>
        ) : null}
        {step === 2 ? (
          <>
            <BellRing size={20} strokeWidth={1.8} />
            <span>
              <small>{x.remind}</small>
              <strong>{x.title}</strong>
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

export function LandingPage() {
  const { content, locale, localizePath } = useLocale();
  const l = content.landing;
  const offer = cloudOffer[locale].prices;

  // Whoever scrolls to „So funktioniert es“ has looked at the product.
  useEffect(() => {
    const how = document.getElementById('how');
    if (!how) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) track('product_view');
      },
      { rootMargin: '0px 0px -40% 0px' }
    );
    observer.observe(how);
    return () => observer.disconnect();
  }, []);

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
              <a className="btn primary lg" href={SIGN_UP_URL} onClick={() => track('signup_click')}>
                {l.hero.primaryCta}
                <ArrowRight size={18} aria-hidden="true" />
              </a>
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
          <HeroDemo demo={l.demo} locale={locale === 'en' ? 'en' : 'de'}>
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
                <StepStage step={i} example={l.flow.example} locale={locale} />
                <h3>
                  <span className="lp-step-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  {s.title}
                </h3>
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
              <div className="lp-edition-actions">
                <a className="btn primary lg" href={SIGN_UP_URL} onClick={() => track('signup_click')}>
                  {l.editions.beta.cta}
                </a>
                <Link className="lp-textlink" to={localizePath('/#beta')}>
                  {l.editions.beta.secondary}
                </Link>
              </div>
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

      <section id="prices" className="lp-section" aria-labelledby="prices-heading">
        <div className="lp-container">
          <header className="lp-section-head">
            <p className="lp-kicker">{offer.kicker}</p>
            <h2 id="prices-heading">{offer.title}</h2>
            <p>{offer.lead}</p>
          </header>
          <PriceCards heading="h3" />
          <p className="schemas-note">{offer.tax}</p>
        </div>
      </section>

      <section className="lp-section lp-tint" aria-labelledby="faq-heading">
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
              {l.beta.signInPrompt} <a href={SIGN_UP_URL}>{l.beta.signIn}</a>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
