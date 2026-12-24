// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Dropdown: choose one value from a list. Looks and behaves the same in every browser. Shared with
 * the website, so it brings its own styles (select.css) and takes the language as a property. */
import { Check, ChevronDown } from 'lucide';
import { Fragment, useEffect, useId, useRef, useState } from 'react';

import { Glyph, html } from '../lib/html.js';
import { groupRuns, optionRows, typeAhead } from '../lib/options.js';
import { Popover } from './popover.js';

const TEXT = {
  de: {
    list: 'Auswahl',
    find: 'Liste durchsuchen',
    search: 'Suchen',
    none: 'Nichts gefunden.',
    empty: 'Nichts mehr zur Auswahl.',
  },
  en: {
    list: 'Choices',
    find: 'Search the list',
    search: 'Search',
    none: 'Nothing found.',
    empty: 'Nothing left to choose.',
  },
};
/** Longer lists have a search field. */
const LONG = 12;
/** Letters typed within this time (ms) belong together. */
const PAUSE = 700;

/**
 * `options` holds `[value, name]` pairs and groups `{ group, options }`. `set(value)` runs when
 * another value is chosen. `placeholder` stands in the field while no entry has the value, also for
 * lists that add something and stay empty. The field needs a name: `aria-label`, or a label around it
 * or pointing to its `id`.
 */
export function Select({
  value,
  set,
  options,
  placeholder = '',
  disabled,
  class: cls = '',
  locale = 'de',
  ...p
}) {
  const words = TEXT[locale];
  const [open, setOpen] = useState(false),
    [active, setActive] = useState(0),
    [q, setQ] = useState('');
  const btn = useRef(null),
    search = useRef(null),
    typed = useRef({ text: '', at: 0 }),
    id = useId();
  const rows = optionRows(options);
  const current = rows.find((x) => x.value === String(value ?? ''));
  const longest = rows.reduce((a, x) => (x.name.length > a.length ? x.name : a), placeholder);
  const long = rows.length > LONG;
  const list = q.trim()
    ? rows.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()))
    : rows;
  const on = open && list[active] ? `${id}-${active}` : undefined;

  useEffect(() => {
    // On a touch screen the search field would bring up the keyboard.
    if (open && long && !matchMedia('(pointer: coarse)').matches)
      search.current.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (on) document.getElementById(on).scrollIntoView({ block: 'nearest' });
  }, [on, q]);

  const show = (at = rows.indexOf(current)) => {
    setQ('');
    setActive(Math.max(0, at));
    setOpen(true);
  };
  const close = (focus) => {
    setOpen(false);
    if (focus) btn.current.focus();
  };
  const pick = (row) => {
    close(true);
    if (row && row !== current) set(row.raw);
  };
  /** Letters lead to the entry that starts with them. */
  const jump = (e, from) => {
    const at = Date.now(),
      going = typed.current.text && at - typed.current.at < PAUSE;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || (e.key === ' ' && !going))
      return undefined;
    typed.current = { text: (going ? typed.current.text : '') + e.key, at };
    return typeAhead(rows, typed.current.text, from);
  };
  const key = (e) => {
    if (e.nativeEvent.isComposing) return;
    const searching = e.target === search.current;
    if (!open) {
      const to = jump(e, rows.indexOf(current));
      if (to !== undefined) show(to);
      else if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) show();
      else return;
    } else if (e.key === 'Tab') {
      // Back to the field first, so that Tab goes on from there.
      close(true);
      return;
    } else {
      const to = {
        ArrowDown: active + 1,
        ArrowUp: active - 1,
        PageDown: active + 8,
        PageUp: active - 8,
        // In the search field these two move the text cursor.
        ...(searching ? {} : { Home: 0, End: list.length }),
      }[e.key];
      const letter = to === undefined && !searching ? jump(e, active) : undefined;
      if (to !== undefined) setActive(Math.max(0, Math.min(to, list.length - 1)));
      else if (letter !== undefined) setActive(letter);
      else if (e.key === 'Escape') close(true);
      else if (e.key === 'Enter' || (e.key === ' ' && !searching)) {
        if (list[active]) pick(list[active]);
      } else {
        // Typing in the search field triggers no shortcut of the page.
        e.stopPropagation();
        return;
      }
    }
    e.preventDefault();
    e.stopPropagation();
  };

  const entry = (x) => {
    const i = list.indexOf(x);
    return html`<div
      key=${x.value}
      id=${`${id}-${i}`}
      role="option"
      aria-selected=${x === current}
      class=${i === active ? 'at' : ''}
      onPointerMove=${() => i !== active && setActive(i)}
      onClick=${() => pick(x)}
    >
      <span>${x.name}</span>${x === current ? html`<${Glyph} nodes=${Check} />` : null}
    </div>`;
  };
  return html`<${Fragment}><button
      type="button"
      ...${p}
      ref=${btn}
      class=${`input select ${cls}`}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded=${open}
      aria-controls=${open ? id : undefined}
      aria-activedescendant=${on}
      disabled=${disabled}
      onClick=${() => (open ? close() : show())}
      onKeyDown=${key}
    >
      <span class=${current ? '' : 'none'}>${(current?.name ?? placeholder).trim()}</span
      ><span class="size" aria-hidden="true">${longest}</span
      ><${Glyph} nodes=${ChevronDown} />
    </button>
    ${
      open
        ? html`<${Popover}
            anchor=${btn}
            close=${() => close()}
            scrolls
            class="select-pop"
            onKeyDown=${key}
            onMouseDown=${(e) => e.target !== search.current && e.preventDefault()}
          >
            ${
              long
                ? html`<input
                    ref=${search}
                    type="search"
                    role="combobox"
                    aria-label=${words.find}
                    aria-expanded="true"
                    aria-controls=${id}
                    aria-activedescendant=${on}
                    autocomplete="off"
                    placeholder=${words.search}
                    value=${q}
                    onChange=${(e) => {
                      setQ(e.target.value);
                      setActive(0);
                    }}
                  />`
                : null
            }
            ${list.length ? null : html`<p class="pop-p" role="status">${q ? words.none : words.empty}</p>`}
            <div id=${id} role="listbox" aria-label=${p['aria-label'] ?? words.list} hidden=${!list.length}>
              ${groupRuns(list).map(({ group, rows: own }) =>
                group
                  ? html`<div key=${group} role="group" aria-label=${group}>
                      <b aria-hidden="true">${group}</b>${own.map(entry)}
                    </div>`
                  : own.map(entry)
              )}
            </div>
          </${Popover}>`
        : null
    }</${Fragment}>`;
}
