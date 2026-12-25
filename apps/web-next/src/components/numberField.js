// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Number field: a whole number with its unit, typed or stepped, and "unlimited" where that is a choice. */
import { useEffect, useRef, useState } from 'react';

import { html } from '../lib/html.js';
import { wholeNumber } from '../lib/values.js';
import { Btn, IconBtn } from './kit.js';

/**
 * `set(value)` runs with every change: the number, `Infinity` for unlimited, or null while the entry
 * is empty or not between `min` and `max`. `unit` stands behind the number: a word, or `[one, many]`.
 * `unlimited` is the name of that choice; without it there is only the number. `label` names the
 * field for screen readers; the visible name stands outside, as with every other field.
 */
export function NumberField({
  value,
  set,
  min = 0,
  max = 999,
  unit,
  unlimited,
  label,
  error,
  disabled,
  ...p
}) {
  const endless = value === Infinity;
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : ''),
    [left, setLeft] = useState(false);
  const input = useRef(null);
  const number = wholeNumber(text, min, max);
  useEffect(() => {
    if (value !== Infinity && value !== number) setText(value == null ? '' : String(value));
  }, [value]);

  const change = (next) => {
    setText(next);
    setLeft(false);
    set?.(wholeNumber(next, min, max));
  };
  const step = (by) => {
    const from = number ?? (by > 0 ? min - 1 : min + 1);
    change(String(Math.min(max, Math.max(min, from + by))));
  };
  const toggle = () => {
    if (!endless) return set?.(Infinity);
    change(number === null ? String(min) : text);
    // The number is the next thing to look at, but a touch screen would open its keyboard.
    if (!matchMedia('(pointer: coarse)').matches)
      requestAnimationFrame(() => input.current?.select());
  };
  const off = disabled || endless;
  const problem =
    error ||
    (left && !endless && number === null ? `Bitte eine ganze Zahl von ${min} bis ${max}.` : null);
  const word = Array.isArray(unit) ? unit[number === 1 ? 0 : 1] : unit;
  return html`<span class="number">
    <span class="number-f" data-off=${off ? '' : undefined}>
      <input
        autocomplete="off"
        inputmode="numeric"
        ...${p}
        ref=${input}
        class="input"
        role="spinbutton"
        aria-label=${label}
        aria-valuemin=${min}
        aria-valuemax=${max}
        aria-valuenow=${number ?? undefined}
        aria-valuetext=${word && number !== null ? `${number} ${word}` : undefined}
        aria-invalid=${!!problem}
        style=${{ width: String(max).length + 1 + 'ch' }}
        disabled=${off}
        value=${text}
        onChange=${(e) => change(e.target.value)}
        onBlur=${() => setLeft(true)}
        onKeyDown=${(e) => {
          const by = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
          if (!by) return;
          e.preventDefault();
          step(by);
        }}
      />${word ? html`<span aria-hidden="true">${word}</span>` : null}
      <${IconBtn}
        n="minus"
        s=${16}
        label=${`Weniger${label ? ': ' + label : ''}`}
        title="Weniger"
        disabled=${off || (number !== null && number <= min)}
        onClick=${() => step(-1)}
      />
      <${IconBtn}
        n="plus"
        s=${16}
        label=${`Mehr${label ? ': ' + label : ''}`}
        title="Mehr"
        disabled=${off || (number !== null && number >= max)}
        onClick=${() => step(1)}
      />
    </span>
    ${unlimited ? html`<${Btn} icon="infinity" aria-pressed=${endless} disabled=${disabled} onClick=${toggle}>${unlimited}</${Btn}>` : null}
    ${problem ? html`<small class="err" role="alert">${problem}</small>` : null}
  </span>`;
}
