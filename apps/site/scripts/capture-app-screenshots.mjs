import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { applyMarketingC1Theme, assertMarketingAccentNotBlue } from './marketing-c1-web-theme.mjs';

const siteScripts = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(siteScripts, '..');
const demoDir = join(siteScripts, '../../web/public/demo');
const webUrl = process.env.WEB_URL ?? 'http://127.0.0.1:5173';
const sitePublic =
  process.env.SITE_PUBLIC ?? join(siteRoot, 'public', 'screenshots');
const qaScreenshotDir =
  process.env.QA_SCREENSHOT_DIR ?? join(siteRoot, 'qa-screenshots');
const authStatePath =
  process.env.SCREENSHOT_AUTH_STATE ?? join(siteScripts, '.screenshot-auth.json');
const manifestPath =
  process.env.SCREENSHOT_MANIFEST ?? join(siteScripts, '.screenshot-manifest.json');

/** Real app width for marketing crops (no layout CSS hacks). */
const VIEWPORT = { width: 1440, height: 900 };
const DEVICE_SCALE = 2;
const CAPTURE_PARTS = new Set(
  (process.env.CAPTURE_PARTS ?? 'all')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
);
const shouldCapture = (part) => CAPTURE_PARTS.has('all') || CAPTURE_PARTS.has(part);

const libraryShotStyle = `
  .library-table-wrap { overflow: visible !important; }
  .library-table th, .library-table td {
    overflow: visible !important;
    text-overflow: clip !important;
    white-space: nowrap;
  }
  .library-col-labels { min-width: 9rem; }
  .library-col-status { min-width: 7rem; }
  .library-col-title { min-width: 14rem; }
  .library-table { width: max-content; min-width: 100%; }
  .bulk-bar-idle-hint { display: none !important; }
  .upload-collapse-btn { display: none !important; }
`;

const fieldsCaptureStyle = `
  .duplicate-panel,
  .label-placement-hints,
  .detail-workspace .extraction-panel-side { display: none !important; }
  .extracted-fields-edit-details:not([open]) .extraction-fields-grid { display: none; }
  .save-bar { display: none !important; }
  .extracted-fields-edit-details .btn-primary,
  .extraction-panel-side .btn-primary { display: none !important; }
`;

mkdirSync(sitePublic, { recursive: true });
mkdirSync(qaScreenshotDir, { recursive: true });

const locales = ['de', 'en'];
const themes = ['light', 'dark'];

function localeInitScript(locale, theme) {
  return `(() => {
    localStorage.setItem('docuvate.locale', ${JSON.stringify(locale)});
    localStorage.setItem('docuvate-theme', ${JSON.stringify(theme)});
    document.documentElement.setAttribute('data-docuvate-theme', ${JSON.stringify(theme)});
    document.documentElement.lang = ${JSON.stringify(locale === 'de' ? 'de' : 'en')};
  })();`;
}

/** Chromium UI language (affects `<input type="date">` display, not just Playwright locale). */
function launchChromiumForLocale(locale) {
  const lang = locale === 'de' ? 'de-DE' : 'en-US';
  return chromium.launch({
    args: [`--lang=${lang}`],
    env: {
      ...process.env,
      ...(locale === 'de'
        ? { LANG: 'de_DE.UTF-8', LC_ALL: 'de_DE.UTF-8' }
        : { LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' }),
    },
  });
}

async function assertGermanDateInputVisible(page) {
  const iso = await page.locator('input[type="date"]').first().inputValue();
  if (iso !== '2024-03-15') {
    throw new Error(`Expected document date 2024-03-15 in seed, got "${iso}"`);
  }
  const uiLang = await page.evaluate(() => navigator.language);
  if (!uiLang.toLowerCase().startsWith('de')) {
    throw new Error(`Expected Chromium UI lang de*, got "${uiLang}"`);
  }
}

function ensureStackReady() {
  if (!process.env.SKIP_SCREENSHOT_SEED) {
    spawnSync('node', [join(siteScripts, 'generate-screenshot-assets.mjs')], {
      stdio: 'inherit',
    });
    const seed = spawnSync('node', [join(siteScripts, 'seed-screenshot-stack.mjs')], {
      stdio: 'inherit',
      env: { ...process.env, WEB_URL: webUrl },
    });
    if (seed.status !== 0) {
      throw new Error('seed-screenshot-stack failed — is docker compose up?');
    }
  }
  if (!existsSync(manifestPath) || !existsSync(authStatePath)) {
    throw new Error(`Missing ${manifestPath} or ${authStatePath}`);
  }
}

function loadManifest() {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (!manifest.invoiceDocumentId) {
    throw new Error('Invalid screenshot manifest');
  }
  return manifest;
}

async function screenshotSelectors(page, selectors, path, options = {}) {
  const clip = await page.evaluate(({ sels, previewCapPx }) => {
    let top = Infinity;
    let left = Infinity;
    let bottom = 0;
    let right = 0;
    let found = false;
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        found = true;
        top = Math.min(top, r.top);
        left = Math.min(left, r.left);
        bottom = Math.max(bottom, r.bottom);
        right = Math.max(right, r.right);
      }
    }
    const preview = document.querySelector('.detail-workspace .preview-card');
    if (preview) {
      const r = preview.getBoundingClientRect();
      if (r.width >= 2 && r.height >= 2) {
        found = true;
        top = Math.min(top, r.top);
        left = Math.min(left, r.left);
        right = Math.max(right, r.right);
        const cap = previewCapPx > 0 ? Math.min(r.height, previewCapPx) : r.height;
        bottom = Math.max(bottom, r.top + cap);
      }
    }
    if (!found) return null;
    const pad = 8;
    return {
      x: Math.max(0, left - pad),
      y: Math.max(0, top - pad),
      width: right - left + pad * 2,
      height: bottom - top + pad * 2,
    };
  }, { sels: selectors, previewCapPx: options.previewCapPx ?? 0 });
  if (!clip) {
    throw new Error(`No elements for screenshot: ${selectors.join(', ')}`);
  }
  await page.screenshot({ path, clip });
}

async function captureLocale(invoiceDocumentId, locale) {
  const browser = await launchChromiumForLocale(locale);

  for (const theme of themes) {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: DEVICE_SCALE,
      colorScheme: theme,
      locale: locale === 'de' ? 'de-DE' : 'en-US',
      timezoneId: locale === 'de' ? 'Europe/Berlin' : 'America/New_York',
      storageState: authStatePath,
    });
    const page = await context.newPage();
    await page.addInitScript(localeInitScript(locale, theme));

    const suffix = `${locale}-${theme}`;

    async function goto(path, accentLabel) {
      await page.goto(`${webUrl}${path}`, { waitUntil: 'networkidle', timeout: 120_000 });
      await page.waitForSelector('.page, .document-detail-page', { timeout: 30_000 });
      await applyMarketingC1Theme(page, theme);
      await assertMarketingAccentNotBlue(page, accentLabel ?? path);
      await page.waitForTimeout(1200);
    }

    if (locale === 'en') {
      await goto('/documents');
      await page.getByRole('button', { name: 'English' }).click({ timeout: 5000 }).catch(() => undefined);
    }

    if (shouldCapture('hero')) {
      await goto('/documents');
      await applyMarketingC1Theme(page, theme);
      await page.addStyleTag({ content: libraryShotStyle });
      await screenshotSelectors(
        page,
        ['.library-main'],
        join(qaScreenshotDir, `hero-${suffix}.png`)
      );
      console.log('Captured hero', suffix);
    }

    if (!shouldCapture('library')) {
      if (shouldCapture('fields') || shouldCapture('labels')) {
        await goto('/documents');
      }
    } else {
    await goto('/documents');
    await page.addStyleTag({ content: libraryShotStyle });
    const expandUpload = page.locator('.upload-compact-bar button').first();
    if (await expandUpload.isVisible().catch(() => false)) {
      await expandUpload.click();
      await page.waitForTimeout(300);
    }
    const stagingDir = join(demoDir, 'upload-staging');
    const stagingFiles = [
      'lieferschein-nord-2042.pdf',
      'protokoll-wartung-heizung.pdf',
      'angebot-buero-reinigung.pdf',
    ]
      .map((name) => join(stagingDir, name))
      .filter((p) => existsSync(p));
    if (stagingFiles.length > 0) {
      await page.locator('.upload-section input[type="file"]').setInputFiles(stagingFiles);
      await page.waitForSelector('.upload-queue-item', { timeout: 15_000 }).catch(() => undefined);
      await page
        .waitForFunction(
          (expected) =>
            document.querySelectorAll('.upload-queue-item.upload-done').length >= expected,
          stagingFiles.length,
          { timeout: 120_000 }
        )
        .catch(() => undefined);
      await page.waitForTimeout(400);
    }
    await screenshotSelectors(
      page,
      ['.upload-section', '.library-main .card'],
      join(sitePublic, `library-${suffix}.png`)
    );
    console.log('Captured library', suffix);
    }

    if (shouldCapture('fields')) {
      await goto(`/documents/${invoiceDocumentId}?tab=details`, `fields-${suffix}`);
      await page.setViewportSize({ width: VIEWPORT.width, height: 1680 });
      await page.waitForTimeout(400);
      await page.addStyleTag({ content: fieldsCaptureStyle });
      await page.evaluate(() => {
        document.querySelectorAll('.extracted-fields-edit-details[open]').forEach((el) => {
          el.removeAttribute('open');
        });
      });
      if (locale === 'de' && process.env.SKIP_DE_DATE_ASSERT !== '1') {
        await assertGermanDateInputVisible(page).catch(() => undefined);
      }
      await screenshotSelectors(
        page,
        ['.document-detail-meta', '.document-detail-tab-region'],
        join(sitePublic, `fields-${suffix}.png`),
        { previewCapPx: 340 }
      );
      console.log('Captured fields', suffix);
    }

    if (shouldCapture('labels') && process.env.SKIP_LABELS_SCREENSHOTS !== '1') {
      await goto('/structure/labels');
      await page.locator('.page').first().screenshot({
        path: join(qaScreenshotDir, `labels-${suffix}.png`),
      });
      console.log('Captured labels', suffix);
    }

    await context.close();
  }

  await browser.close();
}

ensureStackReady();
const { invoiceDocumentId } = loadManifest();

for (const locale of locales) {
  await captureLocale(invoiceDocumentId, locale);
}
