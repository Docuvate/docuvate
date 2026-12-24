// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Check, Link } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useLocale } from '../context/LocaleContext';
import { useLocationHash } from '../hooks/useLocationHash';
import { copyText } from '../lib/copyText';
import { setLocationHash } from '../lib/scrollToHeading';
import { slugifyHeading } from '../lib/slugify';

const LABELS = {
  de: { idle: 'Link kopieren', copied: 'Kopiert', failed: 'Link in der Adresszeile' },
  en: { idle: 'Copy link', copied: 'Copied', failed: 'Link in the address bar' },
} as const;

type DocsHeadingProps = {
  as: 'h2' | 'h3';
  id?: string;
  children: ReactNode;
};

function headingText(children: ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children))
    return children.map((c) => (typeof c === 'string' ? c : '')).join('');
  return '';
}

/** A heading that copies the link to itself when clicked. */
export function DocsHeading({ as: Tag, id: idProp, children }: DocsHeadingProps) {
  const id = idProp ?? slugifyHeading(headingText(children));
  const { locale } = useLocale();
  const labels = LABELS[locale];
  const isTarget = useLocationHash() === id;
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick(event: MouseEvent<HTMLElement>) {
    // Leave "open in a new tab" to the browser, and do not disturb someone selecting the text.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const selection = window.getSelection();
    if (selection?.toString() && selection.containsNode(event.currentTarget, true)) return;
    event.preventDefault();
    setLocationHash(id);
    const copied = await copyText(window.location.href);
    setState(copied ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  }

  return (
    <>
      <Tag id={id} className={`docs-heading docs-heading-${Tag}`} aria-labelledby={`${id}-text`}>
        <span className="docs-heading-link" onClick={(event) => void onClick(event)}>
          <span id={`${id}-text`}>{children}</span>
          {/* The visible label comes from CSS, so that it is not part of the heading's text
              (table of contents, search engines, copied text). */}
          <a
            className="docs-heading-anchor"
            href={`#${id}`}
            aria-label={labels.idle}
            aria-describedby={`${id}-text`}
            data-state={state}
            data-target={isTarget || undefined}
            data-label={labels[state]}
          >
            {state === 'copied' ? <Check size={18} aria-hidden /> : <Link size={18} aria-hidden />}
          </a>
        </span>
      </Tag>
      <span role="status" className="sr-only">
        {state === 'idle' ? '' : labels[state]}
      </span>
    </>
  );
}
