import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const siteRoot = join(fileURLToPath(import.meta.url), '..', '..');

// Same route list the prerender step used (src/lib/prerenderRoutes.ts, built into the server entry).
const { prerenderRoutes, pageMetaForPath } = await import(
  pathToFileURL(join(siteRoot, 'dist', 'server', 'entry-server.js')).href
);

const baseUrl = process.env.SITE_URL ?? 'https://docuvate.de';
// Of the comparison pages only DocuWare is promoted; the others stay reachable by their address. The
// set drops earlier addresses that point to another page as the canonical one.
const paths = new Set(
  prerenderRoutes
    .filter((p) => !/\/docs\/(vergleiche|comparisons)\/(?!docuware$)/.test(p))
    .map((p) => pageMetaForPath(p).canonicalPath)
);

const urls = [...paths].map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

writeFileSync(join(siteRoot, 'dist', 'sitemap.xml'), xml);
console.log('Wrote sitemap.xml');
