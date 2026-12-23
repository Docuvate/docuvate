import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CARD_HEIGHT, CARD_WIDTH, renderSocialCard } from './social-cards.mjs';

const siteRoot = join(fileURLToPath(import.meta.url), '..', '..');
const clientDir = join(siteRoot, 'dist', 'client');
const serverEntry = join(siteRoot, 'dist', 'server', 'entry-server.js');
const template = readFileSync(join(clientDir, 'index.html'), 'utf8');

const { render, prerenderRoutes } = await import(pathToFileURL(serverEntry).href);

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src)) {
    const s = join(src, entry);
    const d = join(dest, entry);
    if (statSync(s).isDirectory()) {
      copyDir(s, d);
    } else {
      cpSync(s, d);
    }
  }
}

const outDir = join(siteRoot, 'dist');
mkdirSync(outDir, { recursive: true });

const SITE_URL = process.env.SITE_URL ?? 'https://docuvate.de';

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

const jsonLd = (value) =>
  `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;

/** Structured data for search engines, on the two home pages only. */
function homeStructuredData(helmet, url) {
  const organization = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Docuvate',
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/icon-512.png`,
    sameAs: ['https://github.com/Docuvate'],
  };
  const app = {
    '@type': 'SoftwareApplication',
    name: 'Docuvate',
    url,
    description: helmet.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Linux (Docker)',
    inLanguage: ['de', 'en'],
    license: `${SITE_URL}/en/license`,
    publisher: { '@id': organization['@id'] },
  };
  return jsonLd({ '@context': 'https://schema.org', '@graph': [organization, app] });
}

/** Where a page sits, shown by search engines in place of the bare address. */
function breadcrumbs(helmet) {
  const trail = [...helmet.parents, { name: helmet.card.heading, path: helmet.canonicalPath }];
  return jsonLd({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: step.name,
      item: `${SITE_URL}${step.path}`,
    })),
  });
}

/** Everything in the head that depends on the page. */
function headTags(helmet, imagePath, structured) {
  const text = escapeAttr;
  const url = text(`${SITE_URL}${helmet.canonicalPath}`);
  const de = text(`${SITE_URL}${helmet.alternateDePath}`);
  const [locale, otherLocale] = helmet.lang === 'en' ? ['en_US', 'de_DE'] : ['de_DE', 'en_US'];
  return `  <meta name="description" content="${text(helmet.description)}" />
  <link rel="canonical" href="${url}" />
  <link rel="alternate" hreflang="de" href="${de}" />
  <link rel="alternate" hreflang="en" href="${text(`${SITE_URL}${helmet.alternateEnPath}`)}" />
  <link rel="alternate" hreflang="x-default" href="${de}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Docuvate" />
  <meta property="og:locale" content="${locale}" />
  <meta property="og:locale:alternate" content="${otherLocale}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:title" content="${text(helmet.title)}" />
  <meta property="og:description" content="${text(helmet.description)}" />
  <meta property="og:image" content="${text(`${SITE_URL}${imagePath}`)}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="${CARD_WIDTH}" />
  <meta property="og:image:height" content="${CARD_HEIGHT}" />
  <meta property="og:image:alt" content="${text(helmet.card.heading)}" />
  <meta name="twitter:card" content="summary_large_image" />
  ${structured}
`;
}

/** Stops the build when search engines or link previews would get something wrong. */
function checkHelmets(helmets) {
  const paths = new Set(helmets.map((h) => h.canonicalPath));
  const titles = new Map();
  for (const h of helmets) {
    const at = h.canonicalPath;
    if (h.description.length < 40 || h.description.length > 170) {
      throw new Error(
        `${at}: description has ${h.description.length} characters, wanted 40 to 170`
      );
    }
    if (/[`\]]/.test(h.description)) throw new Error(`${at}: description contains markup`);
    for (const other of [h.alternateDePath, h.alternateEnPath]) {
      if (!paths.has(other)) throw new Error(`${at}: links to missing language version ${other}`);
    }
    const key = `${h.lang} ${h.title}`;
    if ((titles.get(key) ?? at) !== at) {
      throw new Error(`${at}: same title as ${titles.get(key)}: ${h.title}`);
    }
    titles.set(key, at);
  }
}

const pages = prerenderRoutes.map((route) => ({ route, ...render(route) }));
checkHelmets(pages.map((page) => page.helmet));

const written = new Set();
for (const { route, html, helmet } of pages) {
  const isHome = route === '/' || route === '/en';
  const imagePath = `/og${helmet.canonicalPath === '/' ? '/home' : helmet.canonicalPath.replace(/\/$/, '')}.jpg`;
  if (!written.has(imagePath)) {
    const file = join(outDir, imagePath);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, await renderSocialCard(helmet.card));
    written.add(imagePath);
  }

  const structured = isHome
    ? homeStructuredData(helmet, `${SITE_URL}${helmet.canonicalPath}`)
    : breadcrumbs(helmet);
  const doc = template
    .replace('<html lang="de">', `<html lang="${helmet.lang}">`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttr(helmet.title)}</title>`)
    .replace('</head>', () => `${headTags(helmet, imagePath, structured)}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);

  const filePath = join(outDir, route.replace(/^\//, ''), 'index.html');
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, doc);
}
// GitHub Pages serves this for unknown addresses. The app starts empty and looks at the address, so
// links to marketplace entries published after this build work too.
writeFileSync(
  join(outDir, '404.html'),
  template.replace('</head>', '  <meta name="robots" content="noindex" />\n</head>')
);

for (const entry of readdirSync(clientDir)) {
  if (entry === 'index.html') continue;
  const s = join(clientDir, entry);
  const d = join(outDir, entry);
  if (statSync(s).isDirectory()) {
    copyDir(s, d);
  } else {
    cpSync(s, d);
  }
}

console.log(`Prerendered ${prerenderRoutes.length} routes to ${outDir}`);
