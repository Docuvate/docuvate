// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Writes llms.txt (short map of the site) and llms-full.txt (text of all docs pages) from the
 * prerendered pages, so both always say what the site says.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const siteRoot = join(fileURLToPath(import.meta.url), '..', '..');
const dist = join(siteRoot, 'dist');
const { docsGuides } = await import(pathToFileURL(join(dist, 'server', 'entry-server.js')).href);
const baseUrl = process.env.SITE_URL ?? 'https://docuvate.de';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#x27': "'", '#39': "'" };
const plain = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&(#?\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .trim();

/** Markdown of one prerendered docs page: headings, paragraphs, lists, tables and code. */
function markdown(html) {
  const article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1];
  if (!article) throw new Error('docs page without <article>');
  const code = [];
  const marked = article
    .replace(/<(svg|button)[\s\S]*?<\/\1>/g, '')
    .replace(/<span>Terminal<\/span>/g, '')
    .replace(/<pre[^>]*>([\s\S]*?)<\/pre>/g, (_, body) => {
      code.push(plain(body));
      return `\n\n@@CODE${code.length - 1}@@\n\n`;
    })
    .replace(/<h([1-6])[^>]*>/g, (_, level) => `\n\n${'#'.repeat(Number(level) + 1)} `)
    .replace(/<li[^>]*>/g, '\n- ')
    .replace(/<\/(td|th)>/g, ' | ')
    .replace(/<tr[^>]*>/g, '\n| ')
    .replace(
      /<(p|div|section|ul|ol|table|header)\b[^>]*>|<\/(h[1-6]|p|div|section|ul|ol|table|header)>/g,
      '\n\n'
    )
    .replace(/<br\s*\/?>/g, '\n');
  return plain(marked)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/- \n+/g, '- ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/@@CODE(\d+)@@/g, (_, i) => `\`\`\`\n${code[Number(i)]}\n\`\`\``);
}

const pages = docsGuides.map((guide) => {
  const html = readFileSync(join(dist, 'en', guide.en, 'index.html'), 'utf8');
  const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  const lead = html.match(/<p class="docs-page-lead">([\s\S]*?)<\/p>/)?.[1];
  if (!title) throw new Error(`no title on ${guide.en}`);
  return {
    area: guide.area,
    title: plain(title),
    lead: lead ? plain(lead) : '',
    url: `${baseUrl}/en${guide.en}`,
    text: markdown(html),
  };
});

const links = (area) =>
  pages
    .filter((p) => p.area === area)
    .map((p) => `- [${p.title}](${p.url})${p.lead ? `: ${p.lead}` : ''}`)
    .join('\n');

const intro = `# Docuvate

> Docuvate stores documents, reads fields such as amounts, dates and contract terms from them, and asks a person when it is not certain. It runs on ordinary CPUs, without external AI services.

Docuvate Cloud (app.docuvate.de) is free to start, with 15 new documents a month; larger plans have a waitlist. The Community Edition can be self-hosted; it is source-available under the Sustainable Use License 1.0, not open source in the OSI sense. Text and data mining of this site is allowed, including for training AI models. The site is available in German (${baseUrl}/) and English (${baseUrl}/en).`;

writeFileSync(
  join(dist, 'llms.txt'),
  `${intro}

## Using Docuvate

${links('cloud')}

## Self-hosting and development

${links('technical')}
- [REST API reference](${baseUrl}/en/docs/api): all endpoints
- [OpenAPI description](${baseUrl}/openapi.en.json): the same as JSON

## More

- [Features](${baseUrl}/en/funktionen): what Docuvate does today and what is still missing
- [Marketplace](${baseUrl}/en/marktplatz): ready-made schemas, label sets and automations
- [Docuvate Prism](${baseUrl}/en/prism): how the experimental model for reading fields works
- [Trust and security](${baseUrl}/en/vertrauen): hosting, data protection, known limits
- [Source code](https://github.com/Docuvate/docuvate)

## Optional

- [All docs in one file](${baseUrl}/llms-full.txt)
`
);
writeFileSync(
  join(dist, 'llms-full.txt'),
  `${intro}\n\n${pages.map((p) => `---\n\nSource: ${p.url}\n\n${p.text}`).join('\n\n')}\n`
);
console.log(`Wrote llms.txt and llms-full.txt (${pages.length} docs pages)`);
