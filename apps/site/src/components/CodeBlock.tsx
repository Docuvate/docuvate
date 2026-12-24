// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CodeBlock as Block, type CodeLine } from '@docuvate/web-next/src/components/codeBlock.js';
import highlights from '../generated/code-highlights.json';
import { useLocale } from '../context/LocaleContext';

/** Coloured at build time by scripts/materialize-code-highlights.mjs. */
const HIGHLIGHTS = highlights as unknown as Record<string, { lang: string; lines: CodeLine[] }>;

export function InlineCode({ children }: { children: string }) {
  return <code className="inline-code-chip">{children}</code>;
}

/** The code block of the design system for code of the site's content. */
export function CodeBlock({
  code,
  filename = 'Terminal',
  title,
}: {
  code: string;
  filename?: string;
  title?: string;
}) {
  const { locale } = useLocale();
  const found = HIGHLIGHTS[code];
  return (
    <figure className="docs-code">
      {title ? <figcaption>{title}</figcaption> : null}
      <Block
        code={code}
        lines={found?.lines}
        name={filename}
        command={found?.lang === 'shell' && !code.includes('\n')}
        locale={locale}
      />
    </figure>
  );
}
