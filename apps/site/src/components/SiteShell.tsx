// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Link, useLocation, type Location } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { observeSiteHeaderHeight } from '../lib/siteHeaderHeight';
import { isScalarApiHash } from '../lib/apiPageScroll';
import { cloudOffer } from '../content/cloudOffer';
import { SIGN_UP_URL } from '../lib/appUrl';
import { track } from '../lib/stats';
import { useLocale } from '../context/LocaleContext';
import { switchLocalePath, type SiteLocale } from '../lib/routes';
import { comparisonsDetailPath } from '../lib/compareData';
import { primaryNavLinks, resolvePrimaryNavKey } from '../lib/sitePrimaryNav';
import { useDocuvateTheme } from '../lib/useDocuvateTheme';
import { HelpButton } from './HelpButton';
import { MobileNav } from './MobileNav';
import { SiteLogo } from './SiteLogo';

const GITHUB_URL = 'https://github.com/Docuvate/docuvate';

/** The API reference keeps its place; section names of other pages differ between the languages. */
function localeSwitchHref(target: SiteLocale, { pathname, hash }: Location): string {
  const path = switchLocalePath(target, pathname);
  return isScalarApiHash(hash) ? `${path}${hash}` : path;
}

function LocaleSwitcher({ locale }: { locale: SiteLocale }) {
  const location = useLocation();
  const targetLocale: SiteLocale = locale === 'de' ? 'en' : 'de';
  const href = localeSwitchHref(targetLocale, location);
  return (
    <Link
      className="btn ghost locale-switch"
      to={href}
      hrefLang={targetLocale === 'en' ? 'en' : 'de'}
    >
      {targetLocale === 'en' ? 'EN' : 'DE'}
    </Link>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useDocuvateTheme();
  const { locale } = useLocale();
  const label = locale === 'de' ? 'Farbschema umschalten' : 'Toggle color theme';

  function toggle() {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }

  return (
    <button type="button" className="icon theme-toggle" onClick={toggle} aria-label={label}>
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
    /^\/(impressum|datenschutz|lizenz|license|agb|widerruf|auftragsverarbeitung|vertrag-widerrufen|kuendigen)\/?$/.test(
      path
    );
  const offerLinks = cloudOffer[locale].links;
  const licensePath = locale === 'de' ? '/lizenz' : '/license';
  const activeNavKey = resolvePrimaryNavKey(path);

  const headerCtaLabel = content.landing.hero.primaryCta;
  const headerCta = (
    <a className="btn primary header-cta" href={SIGN_UP_URL} onClick={() => track('signup_click')}>
      {headerCtaLabel}
    </a>
  );

  return (
    <div className="site-chrome">
      <header className={`site-header${onLanding ? ' site-header-on-hero' : ''}`}>
        <div className="site-container site-header-inner">
          <Link className="site-brand" to={localizePath('/')}>
            <SiteLogo />
          </Link>
          <nav className="site-nav" aria-label="Primary">
            {primaryNavLinks(content.nav).map(({ key, to, label }) => (
              <Link
                key={key}
                to={localizePath(to)}
                aria-current={activeNavKey === key ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="site-header-actions">
            <ThemeToggle />
            <LocaleSwitcher locale={locale} />
            {headerCta}
            <MobileNav onLanding={onLanding} ctaTo={SIGN_UP_URL} ctaLabel={headerCtaLabel} />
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
        <div className="site-container site-footer-grid">
          <div className="site-footer-brand">
            <Link className="site-brand site-footer-logo" to={localizePath('/')}>
              <SiteLogo />
            </Link>
            <p>{content.footer.tagline}</p>
          </div>
          <nav aria-labelledby="footer-product">
            <strong id="footer-product">{content.footer.product}</strong>
            <Link to={localizePath('/funktionen')}>{content.nav.features}</Link>
            <Link to={localizePath('/preise')}>{cloudOffer[locale].pricesNav}</Link>
            <Link to={localizePath('/docs')}>{content.nav.docs}</Link>
            <Link to={comparisonsDetailPath(locale, 'docuware')}>{content.nav.compare}</Link>
            <Link to={localizePath('/marktplatz')}>{content.nav.marketplace}</Link>
            <Link to={localizePath('/vertrauen')}>{content.nav.trust}</Link>
            <a href="/status/">Status</a>
            <a href="https://app.docuvate.de/">{locale === 'de' ? 'Anmelden' : 'Sign in'}</a>
          </nav>
          <nav aria-labelledby="footer-developers">
            <strong id="footer-developers">{content.footer.developers}</strong>
            <Link to={localizePath('/docs/self-hosting')}>Self-Hosting</Link>
            <Link to={localizePath('/docs/api')}>{content.nav.api}</Link>
            <Link to={localizePath('/docs/sdks')}>{content.nav.sdks}</Link>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              {content.footer.github}
            </a>
          </nav>
          <nav aria-labelledby="footer-assistants">
            <strong id="footer-assistants">{content.footer.assistants}</strong>
            <Link
              to={localizePath(
                locale === 'de' ? '/docs/service-schluessel#mcp' : '/docs/service-api-keys#mcp'
              )}
            >
              MCP
            </Link>
            <a href="/llms.txt">llms.txt</a>
            <a href="/llms-full.txt">llms-full.txt</a>
            <a href={locale === 'de' ? '/openapi.json' : '/openapi.en.json'}>OpenAPI</a>
            <a href="/sitemap.xml">Sitemap</a>
          </nav>
          <nav aria-labelledby="footer-legal">
            <strong id="footer-legal">{content.footer.legal}</strong>
            <Link to={localizePath('/impressum')}>{content.footer.imprint}</Link>
            <Link to={localizePath('/datenschutz')}>{content.footer.privacy}</Link>
            <Link to={localizePath('/agb')}>{offerLinks.terms}</Link>
            <Link to={localizePath('/auftragsverarbeitung')}>{offerLinks.dataProcessing}</Link>
            <Link to={localizePath(licensePath)}>{content.footer.license}</Link>
            <a href={`mailto:${content.footer.contactEmail}`}>{content.footer.contactEmail}</a>
          </nav>
        </div>
        <div className="site-container site-footer-bottom footer-locale-links">
          <span>{content.footer.copyrightLine}</span>
          <Link
            to={localeSwitchHref(locale === 'de' ? 'en' : 'de', location)}
            hrefLang={locale === 'de' ? 'en' : 'de'}
            lang={locale === 'de' ? 'en' : 'de'}
          >
            {locale === 'de' ? 'English' : 'Deutsch'}
          </Link>
        </div>
      </footer>
      <HelpButton />
    </div>
  );
}
