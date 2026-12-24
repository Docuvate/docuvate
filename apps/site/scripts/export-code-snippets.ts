import { deContent } from '../src/content/de';
import { docsExtendedDe } from '../src/content/docs-extended/de';
import { docsExtendedEn } from '../src/content/docs-extended/en';
import { enContent } from '../src/content/en';

/** Every code block of the docs with its language. The guides show nothing but commands. */
const snippets = [
  ...[deContent, enContent].flatMap(({ sdks }) =>
    [sdks.node, sdks.flutter].flatMap((pkg) => [
      { lang: pkg.installSnippetLanguage, code: pkg.installSnippet },
      ...pkg.examples.map(({ language, code }) => ({ lang: language, code })),
    ])
  ),
  ...[docsExtendedDe, docsExtendedEn]
    .flatMap((guides) => Object.values(guides))
    .flatMap((guide) => ('sections' in guide ? guide.sections : []))
    .flatMap((section) => [section.code, ...(section.steps ?? []).map((step) => step.code)])
    .filter((code) => code !== undefined)
    .map((code) => ({ lang: 'shell', code })),
];
process.stdout.write(JSON.stringify(snippets));
