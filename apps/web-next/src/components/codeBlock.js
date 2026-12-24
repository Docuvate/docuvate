// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Code with a copy button. Shared with the website, so it brings its own styles (codeBlock.css) and
 * takes the language as a property. The colours come ready from apps/storybook/highlight.js. */
import { Check, ChevronDown, ChevronRight, Copy, FileCode2, Terminal, WrapText } from 'lucide';
import { useEffect, useRef, useState } from 'react';

import { Glyph, html } from '../lib/html.js';

const TEXT = {
  de: { copy: 'Kopieren', copied: 'Kopiert', marked: 'Markiert', wrap: 'Zeilen umbrechen' },
  en: { copy: 'Copy', copied: 'Copied', marked: 'Selected', wrap: 'Wrap lines' },
};
const PHONE = '(max-width: 767px)';

/** Copies a text. Where the browser refuses, `onRefused` selects it for the person instead. */
function CopyButton({ text, locale = 'de', onRefused }) {
  const [state, setState] = useState('copy');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const words = TEXT[locale];
  async function copy() {
    let next = 'copied';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      onRefused();
      next = 'marked';
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(setState, 2000, 'copy');
  }
  return html`<button
    type="button"
    class="code-block-button code-block-copy"
    data-state=${state}
    onClick=${copy}
  >
    <${Glyph} nodes=${state === 'copied' ? Check : Copy} /><span aria-live="polite"
      >${words[state]}</span
    >
  </button>`;
}

/** Short words stay whole when a line wraps, so an option such as `-Fc` is never torn apart. */
const isWord = (text) => text.length <= 24 && !/\s/.test(text);

/**
 * `lines` holds the coloured parts of every line as [text, role]; without it the code is plain.
 * `command` shows a single command without a head, `collapsed` starts closed behind its name.
 */
export function CodeBlock({ code, lines, name = 'Code', command, collapsed, locale = 'de' }) {
  const [open, setOpen] = useState(!collapsed);
  const [choice, setChoice] = useState(null);
  const [phone, setPhone] = useState(false);
  const [tooLong, setTooLong] = useState(false);
  const body = useRef(null);
  // Until someone chooses, the style sheet wraps on phones, also before this script runs.
  const wrapped = choice ?? phone;

  useEffect(() => {
    const query = matchMedia(PHONE);
    const follow = () => setPhone(query.matches);
    follow();
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);

  useEffect(() => {
    if (command || !open) return undefined;
    const pre = body.current;
    const measure = () => {
      const height = parseFloat(getComputedStyle(pre).lineHeight) * 1.5;
      setTooLong(
        wrapped
          ? [...pre.querySelectorAll('.code-line')].some((line) => line.offsetHeight > height)
          : pre.scrollWidth > pre.clientWidth + 1
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pre);
    return () => observer.disconnect();
  }, [code, lines, command, open, wrapped]);

  const select = () => {
    setOpen(true);
    // After the block has opened.
    requestAnimationFrame(() => getSelection().selectAllChildren(body.current));
  };
  const scrolls = tooLong && !wrapped;
  const pre = html`<pre
    ref=${body}
    hidden=${!open}
    ...${scrolls ? { tabIndex: 0, role: 'region', 'aria-label': name } : {}}
  ><code>${(lines ?? code.split('\n').map((text) => [[text, 'text']])).map(
    (line, i) =>
      html`<span key=${i} class="code-line"
        >${line.map(
          ([text, role], k) =>
            html`<span key=${k} class=${`code-${role}${isWord(text) ? ' code-word' : ''}`}
              >${text}</span
            >`
        )}${'\n'}</span
      >`
  )}</code></pre>`;
  const copy = html`<${CopyButton} text=${code} locale=${locale} onRefused=${select} />`;

  if (command) return html`<div class="code-block code-block-command">${pre}${copy}</div>`;
  return html`<div class="code-block" data-wrap=${choice === null ? undefined : String(choice)}>
    <div class="code-block-head">
      ${
        collapsed
          ? html`<button
              type="button"
              class="code-block-button"
              aria-expanded=${open}
              onClick=${() => setOpen(!open)}
            >
              <${Glyph} nodes=${open ? ChevronDown : ChevronRight} />${name}
            </button>`
          : html`<span class="code-block-name">
              <${Glyph} nodes=${name === 'Terminal' ? Terminal : FileCode2} /><span>${name}</span>
            </span>`
      }
      ${
        open &&
        tooLong &&
        html`<button
          type="button"
          class="code-block-button code-block-wrap"
          aria-pressed=${wrapped}
          aria-label=${TEXT[locale].wrap}
          title=${TEXT[locale].wrap}
          onClick=${() => setChoice(!wrapped)}
        >
          <${Glyph} nodes=${WrapText} />
        </button>`
      }
      ${copy}
    </div>
    ${pre}
  </div>`;
}
