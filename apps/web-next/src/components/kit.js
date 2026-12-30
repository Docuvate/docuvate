// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Building blocks: button, menu attached to its trigger, dialog, switch, page frame, page preview. */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Icon, html } from '../lib/html.js';
import { Topbar } from './shell.js';

/** Keyboard listener that stays registered while the screen redraws, so no key press gets lost. */
export function useKeydown(fn) {
  const ref = useRef(fn);
  useLayoutEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const on = (e) => {
      if (!e.defaultPrevented && e.target.closest) ref.current(e);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
}

/** A screen: path on top, content below. */
export const Page = ({ crumbs, cls = '', children }) =>
  html`<${Fragment}><${Topbar} crumbs=${crumbs} /><div class="content ui"><div class=${'page ' + cls}>${children}</div></div></${Fragment}>`;

/** Symbols a person can choose for schemas and automations. */
export function IconPick({ value, set, onClose, icons, title = 'Symbol wählen' }) {
  return html`<${Dialog} title=${title} onClose=${onClose}><div class="icons" role="group" aria-label=${title}>${icons.map(
    (n) =>
      html`<button
        type="button"
        key=${n}
        aria-label=${n}
        aria-pressed=${n === value}
        onClick=${() => {
          if (n !== value) set(n);
          onClose();
        }}
      >
        <${Icon} n=${n} s=${22} />
      </button>`
  )}</div></${Dialog}>`;
}
/** True while the window is narrow; follows resizing and rotating. */
export function useNarrow(max = 900) {
  const [on, set] = useState(innerWidth <= max);
  useEffect(() => {
    const f = () => set(innerWidth <= max);
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, [max]);
  return on;
}

export const Btn = ({ kind = '', icon, children, ...p }) =>
  html`<button type="button" ...${p} class=${`btn ${kind} ${p.class || ''}`}>
    ${icon && html`<${Icon} n=${icon} />`}${children}
  </button>`;
export const IconBtn = ({ n, label, s = 18, ...p }) =>
  html`<button
    type="button"
    ...${p}
    class=${'icon ' + (p.class || '')}
    aria-label=${label}
    title=${p.title || label}
  >
    <${Icon} n=${n} s=${s} />
  </button>`;
export const Switch = ({ on, set, label, disabled }) =>
  html`<button
    type="button"
    role="switch"
    class="switch"
    aria-checked=${!!on}
    aria-label=${label}
    disabled=${disabled}
    onClick=${() => set(!on)}
  >
    <span></span>
  </button>`;
export const Seg = ({ items, value, set, label }) =>
  html`<div class="seg" role="group" aria-label=${label}>
    ${items.map(([id, l]) => html`<button type="button" key=${id} aria-pressed=${value === id} onClick=${() => set(id)}>${l}</button>`)}
  </div>`;
/** `tone`: ok, warn, err, info or acc; neutral without one. */
export const Badge = ({ tone = '', children, ...p }) =>
  html`<span ...${p} class=${'badge ' + tone}>${children}</span>`;
export const Dot = ({ c }) => html`<span class="cdot" style=${{ background: c }}></span>`;
export const Empty = ({ icon = 'inbox', img, tag: T = 'h2', title, children }) =>
  html`<div class="empty">${img ? html`<img src=${img} alt="" height="120" />` : html`<span class="empty-i"><${Icon} n=${icon} s=${24} /></span>`}<${T}>${title}</${T}>${children}</div>`;
export const Field = ({ label, hint, error, children }) =>
  html`<label class="field"
    ><span>${label}</span
    >${children}${error ? html`<small class="err" role="alert">${error}</small>` : hint ? html`<small>${hint}</small>` : null}</label
  >`;
export const Head = ({ title, text, children }) =>
  html`<header class="head">
    <div>
      <h1>${title}</h1>
      ${text && html`<p>${text}</p>`}
    </div>
    <div class="acts">${children}</div>
  </header>`;

/* Menus grow out of their trigger: same outline, no gap. `row`: as wide as the surrounding [data-row]. */
/* Long lists get a search field. */
export function Menu({
  label,
  items,
  icon = 'ellipsis',
  row,
  trigger,
  align = 'right',
  width = 208,
  tcls = '',
  children,
}) {
  const [box, setBox] = useState(null),
    [q, setQ] = useState('');
  const all = items.filter(Boolean),
    long = all.length > 8,
    key0 = (it) => (it.k || (typeof it.t === 'string' ? it.t : '')).toLowerCase(),
    list = long && q.trim() ? all.filter((it) => key0(it).includes(q.trim().toLowerCase())) : all;
  const btn = useRef(null),
    pop = useRef(null);
  const close = (focus) => {
    setBox(null);
    setQ('');
    if (focus) btn.current?.focus();
  };
  const open = () => {
    if (box) return close();
    const a = (row && btn.current.closest('[data-row]')) || btn.current,
      r = a.getBoundingClientRect();
    const est = Math.min(innerHeight * 0.6, 12 + (children ? 100 : 0) + all.length * 36),
      below = innerHeight - r.bottom - 8,
      up = est > below && r.top - 8 > below,
      room = up ? r.top - 8 : below;
    const w = row ? r.width : Math.min(width, innerWidth - 16),
      left = row ? r.left : align === 'left' ? r.left : r.right - w;
    setBox({
      room,
      left: Math.max(8, Math.min(left, innerWidth - w - 8)),
      width: w,
      up,
      ...(up ? { bottom: innerHeight - r.top - 1 } : { top: r.bottom - 1 }),
    });
  };
  useLayoutEffect(() => {
    if (box)
      (
        pop.current?.querySelector('input') ||
        pop.current?.querySelector('[role^=menuitem]:not(:disabled)')
      )?.focus({ preventScroll: true });
  }, [!!box]);
  useEffect(() => {
    if (!box) return undefined;
    const out = (e) => {
      if (!pop.current?.contains(e.target) && !btn.current?.contains(e.target)) close();
    };
    const away = () => close();
    const at = btn.current.getBoundingClientRect(),
      scroll = () => {
        const r = btn.current?.getBoundingClientRect();
        if (!r || Math.abs(r.top - at.top) + Math.abs(r.left - at.left) > 2) close();
      };
    addEventListener('pointerdown', out, true);
    addEventListener('scroll', scroll, true);
    addEventListener('resize', away);
    addEventListener('docuvate:navigate', away);
    return () => {
      removeEventListener('pointerdown', out, true);
      removeEventListener('scroll', scroll, true);
      removeEventListener('resize', away);
      removeEventListener('docuvate:navigate', away);
    };
  }, [!!box]);
  const key = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.stopPropagation();
      if (e.key === 'Escape') e.preventDefault();
      close(e.key === 'Escape');
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const els = [...pop.current.querySelectorAll('[role^=menuitem]:not(:disabled)')],
      i = els.indexOf(document.activeElement);
    els[(i + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length]?.focus();
  };
  // Nothing somebody may do: no dots that open an empty list.
  if (!all.length && !children && !trigger) return null;
  const cls = box ? ` open ${box.up ? 'up' : ''}` : '';
  return html`<${Fragment}>
    <button type="button" ref=${btn} class=${(trigger ? 'trig ' : 'icon ') + tcls + cls} data-open=${box ? 'true' : undefined} aria-haspopup="menu" aria-expanded=${!!box} aria-label=${label} title=${trigger ? undefined : label} onClick=${(
      e
    ) => {
      e.stopPropagation();
      open();
    }}>${trigger || html`<${Icon} n=${icon} s=${18} />`}</button>
    ${
      box &&
      createPortal(
        html`<div
          ref=${pop}
          class=${'pop ui' + (box.up ? ' up' : '') + (row ? ' wide' : '') + (align === 'left' ? ' left' : '')}
          style=${{ left: box.left, width: box.width, top: box.top, bottom: box.bottom, maxHeight: Math.min(box.room, innerHeight * 0.6) }}
          onKeyDown=${key}
          onClick=${(e) => e.stopPropagation()}
        >
          ${children}${long && html`<input type="search" aria-label="Liste durchsuchen" placeholder="Suchen" value=${q} onChange=${(e) => setQ(e.target.value)} />`}${long && !list.length && html`<p class="menu-p">Nichts gefunden.</p>`}
          ${
            list.length > 0 &&
            html`<div role="menu" aria-label=${label}>
              ${list.map(
                (it, i) =>
                  html`<button
                    type="button"
                    key=${i}
                    role=${'on' in it ? 'menuitemcheckbox' : 'menuitem'}
                    aria-checked=${'on' in it ? it.on : undefined}
                    disabled=${it.off}
                    title=${it.off || undefined}
                    class=${it.red ? 'red' : ''}
                    onClick=${() => {
                      if (!it.stay) close();
                      it.run();
                    }}
                  >
                    ${it.icon && html`<${Icon} n=${it.icon} />`}${it.dot && html`<${Dot} c=${it.dot} />`}<span>${it.t}</span>${it.on && html`<${Icon} n="check" />`}
                  </button>`
              )}
            </div>`
          }
        </div>`,
        document.body
      )
    }</${Fragment}>`;
}

/* Keyboard focus stays inside while a dialog or drawer is open and returns afterwards. */
const dialogs = []; // open dialogs, the topmost last
export function Dialog({ title, onClose, children, foot, drawer, wide, bare }) {
  const box = useRef(null),
    closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const back = document.activeElement;
    const seen = (q) =>
      [...box.current.querySelectorAll(q)].find((x) => x.getClientRects().length && !x.disabled);
    (
      seen('.dlg-b input,.dlg-b .select,.dlg-b textarea') ||
      seen('.dlg-f .primary') ||
      seen('.dlg-f .danger') ||
      seen('.dlg-b button') ||
      seen('button')
    )?.focus();
    // Escape works wherever the focus is, and only closes the topmost dialog.
    const me = {},
      esc = (e) => {
        if (
          e.key === 'Escape' &&
          !e.defaultPrevented &&
          dialogs.at(-1) === me &&
          !document.querySelector('.pop')
        ) {
          e.preventDefault();
          e.stopPropagation();
          closeRef.current();
        }
      };
    dialogs.push(me);
    addEventListener('keydown', esc, true);
    return () => {
      dialogs.splice(dialogs.indexOf(me), 1);
      removeEventListener('keydown', esc, true);
      if (back?.isConnected) back.focus?.();
    };
  }, []);
  const key = (e) => {
    if (e.key !== 'Tab') return;
    const all = [
      ...box.current.querySelectorAll(
        'button:not(:disabled),input:not(:disabled),textarea,a[href]'
      ),
    ].filter((x) => x.offsetParent);
    const first = all[0],
      last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  if (bare)
    return createPortal(
      html`<div
        class="veil top-s ui"
        onMouseDown=${(e) => e.target === e.currentTarget && onClose()}
        onKeyDown=${key}
      >
        <section ref=${box} role="dialog" aria-modal="true" aria-label=${title} class="dlg pal">
          <div class="dlg-b">${children}</div>
        </section>
      </div>`,
      document.body
    );
  return createPortal(
    html`<div
      class="veil ui"
      onMouseDown=${(e) => e.target === e.currentTarget && onClose()}
      onKeyDown=${key}
    >
      <section
        ref=${box}
        role="dialog"
        aria-modal="true"
        aria-label=${title}
        class=${(drawer ? 'dlg-r' : 'dlg') + (wide ? ' wide' : '')}
      >
        <div class="dlg-h">
          <h2>${title}</h2>
          <${IconBtn} n="x" label="Schließen" onClick=${onClose} />
        </div>
        <div class="dlg-b">${children}</div>
        ${foot && html`<footer class="dlg-f">${foot}</footer>`}
      </section>
    </div>`,
    document.body
  );
}

/** The one question before anything is deleted. */
export function Ask({ o, onClose }) {
  return html`<${Dialog} title=${o.title} onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="danger solid" onClick=${() => {
    onClose();
    o.run();
  }}>${o.cta}</${Btn}>`}><p><b>Sind Sie sicher?</b> ${o.text}</p></${Dialog}>`;
}

/** Name entry in place: Enter saves, Escape cancels, a problem is explained right there. */
export function InlineName({ label, value = '', save, close, pad = 0 }) {
  const [v, set] = useState(value),
    [err, setErr] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    ref.current.focus();
    ref.current.select();
  }, []);
  const ok = async () => {
    const e = await save(v);
    if (e) {
      setErr(e);
      ref.current?.focus();
    } else close();
  };
  return html`<form
    class="inline"
    style=${{ marginLeft: pad }}
    onSubmit=${(e) => {
      e.preventDefault();
      ok();
    }}
  >
    <div>
      <input
        ref=${ref}
        aria-label=${label}
        aria-invalid=${!!err}
        placeholder=${label}
        maxlength="80"
        value=${v}
        onChange=${(e) => {
          set(e.target.value);
          setErr(null);
        }}
        onKeyDown=${(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            close();
          }
        }}
      /><${IconBtn} n="check" s=${16} label="Speichern" type="submit" /><${IconBtn}
        n="x"
        s=${16}
        label="Abbrechen"
        onClick=${close}
      />
    </div>
    ${err && html`<small class="err" role="alert">${err}</small>`}
  </form>`;
}
