// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { observeSiteHeaderHeight } from '../lib/siteHeaderHeight';
import { useLocale } from '../context/LocaleContext';
import { withLocale, type SiteLocale } from '../lib/routes';
import { comparisonsDetailPath, comparisonsHubPath } from '../lib/compareData';
import { resolvePrimaryNavKey, type PrimaryNavKey } from '../lib/sitePrimaryNav';
import { useDocuvateTheme } from '../lib/useDocuvateTheme';
import { MobileNav } from './MobileNav';
import { SiteLogo } from './SiteLogo';

const GITHUB_URL = 'https://github.com/Docuvate/docuvate';
const GITHUB_LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;
const SECURITY_URL = `${GITHUB_URL}/blob/main/SECURITY.md`;
const RELEASES_URL = `${GITHUB_URL}/releases`;

function LocaleSwitcher({ locale, onDarkHero }: { locale: SiteLocale; onDarkHero: boolean }) {
  const location = useLocation();
  const pathWithoutLocale =
    locale === 'en' ? location.pathname.replace(/^\/en/, '') || '/' : location.pathname;
  const targetLocale: SiteLocale = locale === 'de' ? 'en' : 'de';
  const href = withLocale(targetLocale, pathWithoutLocale);
  return (
    <Link
      className={`btn btn-ghost locale-switch${onDarkHero ? ' locale-switch-on-hero' : ''}`}
      to={href}
      hrefLang={targetLocale === 'en' ? 'en' : 'de'}
    >
      {targetLocale === 'en' ? 'EN' : 'DE'}
    </Link>
  );
}

function ThemeToggle({ onDarkHero }: { onDarkHero: boolean }) {
  const { theme, setTheme } = useDocuvateTheme();
  const { locale } = useLocale();
  const label = locale === 'de' ? 'Farbschema umschalten' : 'Toggle color theme';

  function toggle() {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }

  return (
    <button
      type="button"
      className={`icon-btn icon-btn-touch theme-toggle${onDarkHero ? ' icon-btn-on-hero' : ''}`}
      onClick={toggle}
      aria-label={label}
    >
      {theme === 'light' ? <Moon size={20} aria-hidden /> : <Sun size={20} aria-hidden />}
    </button>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  useEffect(() => observeSiteHeaderHeight(), []);

  const { locale, content, localizePath } = useLocale();
  const location = useLocation();
  const path = location.pathname.replace(/^\/en/, '') || '/';
  const onLanding = path === '/';
  const onLegal =
    path === '/impressum' || path === '/datenschutz' || path === '/lizenz' || path === '/license';
  const licensePath = locale === 'de' ? '/lizenz' : '/license';
  const compareHub = comparisonsHubPath(locale);
  const activeNavKey = resolvePrimaryNavKey(path);

  const navLink = (key: PrimaryNavKey, to: string, label: string) => {
    const localized = localizePath(to);
    // SDKs live under the API entry in the compact desktop header.
    const active = activeNavKey === key || (key === 'api' && activeNavKey === 'sdks');
    return (
      <Link to={localized} aria-current={active ? 'page' : undefined}>
        {label}
      </Link>
    );
  };

  const betaPath = localizePath('/#beta');
  const headerCtaLabel = content.landing.hero.primaryCta;
  const headerCta = (
    <Link
      className={`btn btn-primary header-cta${onLanding ? ' landing-btn-primary' : ''}`}
      to={betaPath}
    >
      {headerCtaLabel}
    </Link>
  );

  return (
    <div className="site-chrome">
      <header className={`site-header${onLanding ? ' site-header-on-hero' : ''}`}>
        <div className="site-container site-header-inner">
          <Link className="site-brand" to={localizePath('/')}>
            <SiteLogo />
          </Link>
          <nav className="site-nav" aria-label="Primary">
            {navLink('docs', '/docs', content.nav.docs)}
            {navLink('marketplace', '/marktplatz', content.nav.marketplace)}
            {navLink('comparisons', compareHub, content.nav.comparisons)}
            <Link to={localizePath('/#editions-heading')}>{content.nav.editions}</Link>
            {navLink('api', '/docs/api', content.nav.api)}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              {content.nav.github}
            </a>
          </nav>
          <div className="site-header-actions">
            <ThemeToggle onDarkHero={onLanding} />
            <LocaleSwitcher locale={locale} onDarkHero={onLanding} />
            {headerCta}
            <MobileNav
              onLanding={onLanding}
              ctaTo={betaPath}
              ctaLabel={headerCtaLabel}
              ctaLandingPrimary={onLanding}
            />
          </div>
        </div>
      </header>
      <main
        className={`site-main${onLanding ? ' site-main-landing' : ''}${onLegal ? ' site-main-legal' : ''}`}
      >
        {children}
      </main>
      <footer
        className={`site-footer${onLanding ? ' site-footer-landing' : ''}${onLegal ? ' site-footer-legal' : ''}`}
      >
        <div className="site-container site-footer-grid site-footer-grid-rich">
          <div className="site-footer-brand">
            <Link className="site-brand site-footer-logo" to={localizePath('/')}>
              <SiteLogo />
            </Link>
            <p>{content.footer.tagline}</p>
          </div>
          <div>
            <strong className="site-footer-heading">{content.footer.product}</strong>
            <div className="site-footer-links site-footer-links-col">
              <Link to={localizePath('/')}>{locale === 'de' ? 'Startseite' : 'Home'}</Link>
              <Link to={localizePath('/docs')}>{content.nav.docs}</Link>
              <Link to={localizePath('/marktplatz')}>{content.nav.marketplace}</Link>
              <Link to={localizePath('/#features-heading')}>
                {locale === 'de' ? 'Funktionen' : 'Features'}
              </Link>
              <Link to={localizePath('/#integrations-heading')}>
                {locale === 'de' ? 'Integrationen' : 'Integrations'}
              </Link>
              <Link to={betaPath}>{content.landing.hero.primaryCta}</Link>
              <a href="https://app.docuvate.de/">{locale === 'de' ? 'Anmelden' : 'Sign in'}</a>
              <Link to={localizePath('/vertrauen')}>{locale === 'de' ? 'Vertrauen' : 'Trust'}</Link>
              <a href="/status/">Status</a>
            </div>
          </div>
          <div>
            <strong className="site-footer-heading">{content.footer.developers}</strong>
            <div className="site-footer-links site-footer-links-col">
              <Link to={localizePath('/docs/api')}>{content.nav.api}</Link>
              <Link to={localizePath('/docs/sdks')}>{content.nav.sdks}</Link>
              <a href="/openapi.json" download>
                {content.footer.openApiJson}
              </a>
              <Link to={localizePath(locale === 'de' ? '/docs/architektur' : '/docs/architecture')}>
                {locale === 'de' ? 'Architektur' : 'Architecture'}
              </Link>
            </div>
          </div>
          <div>
            <strong className="site-footer-heading">{content.footer.comparisons}</strong>
            <div className="site-footer-links site-footer-links-col">
              <Link to={localizePath(compareHub)}>
                {locale === 'de' ? 'Rubrik und Methodik' : 'Rubric and methodology'}
              </Link>
              <Link to={localizePath(comparisonsDetailPath(locale, 'paperless-ngx'))}>
                vs Paperless-ngx
              </Link>
              <Link to={localizePath(comparisonsDetailPath(locale, 'papra'))}>vs Papra</Link>
              <Link to={localizePath(comparisonsDetailPath(locale, 'docspell'))}>vs Docspell</Link>
              <Link to={localizePath(comparisonsDetailPath(locale, 'mayan-edms'))}>
                vs Mayan EDMS
              </Link>
              <Link to={localizePath(comparisonsDetailPath(locale, 'docuware'))}>vs DocuWare</Link>
            </div>
          </div>
          <div>
            <strong className="site-footer-heading">{content.footer.project}</strong>
            <div className="site-footer-links site-footer-links-col">
              <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                {content.footer.github}
              </a>
              <Link to={localizePath(licensePath)}>{content.footer.license}</Link>
              <a href={GITHUB_LICENSE_URL} target="_blank" rel="noreferrer">
                {locale === 'de' ? 'LICENSE (GitHub)' : 'LICENSE (GitHub)'}
              </a>
              <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                {locale === 'de' ? 'Releases' : 'Releases'}
              </a>
              <a href={SECURITY_URL} target="_blank" rel="noreferrer">
                {locale === 'de' ? 'Sicherheit' : 'Security'}
              </a>
              <a href={`mailto:${content.footer.contactEmail}`}>{content.footer.contactEmail}</a>
            </div>
          </div>
          <div>
            <strong className="site-footer-heading">{content.footer.legal}</strong>
            <div className="site-footer-links site-footer-links-col">
              <Link to={localizePath('/impressum')}>{content.footer.imprint}</Link>
              <Link to={localizePath('/datenschutz')}>{content.footer.privacy}</Link>
              <Link to={localizePath(licensePath)}>{content.footer.license}</Link>
            </div>
          </div>
        </div>
        <div className="site-container site-footer-bottom footer-locale-links">
          <p>
            {content.footer.copyrightLine} ·{' '}
            <a href={`mailto:${content.footer.contactEmail}`}>{content.footer.contactEmail}</a> ·{' '}
            <Link to={withLocale('de', path)} hrefLang="de">
              Deutsch
            </Link>
            {' / '}
            <Link to={withLocale('en', path)} hrefLang="en">
              English
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
