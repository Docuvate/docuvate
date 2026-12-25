// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useState } from 'react';
import example from '../content/prism/example.json';
import type { PrismContent } from '../content/prism/types';
import { useLocale } from '../context/LocaleContext';

type Answer = {
  /** Probability by number of the place; tiny ones are left out. */
  places: Record<string, number>;
  none: number;
  confidence: number;
  decision: string;
};

/** The limit from which Prism takes a value over, without and with a confirmed example. */
const LIMITS = [0.988, 0.84] as const;

/** Where each printed text stands on the paper, in percent, in the order of the example file. */
const SPOTS: readonly (readonly [left: number, top: number, look?: 'strong' | 'head'])[] = [
  [10, 5],
  [10, 14, 'strong'],
  [10, 24],
  [50, 24],
  [10, 30],
  [50, 30],
  [10, 36],
  [50, 36],
  [10, 47, 'head'],
  [72, 47, 'head'],
  [10, 53],
  [72, 53],
  [28, 65],
  [72, 65],
  [28, 73],
  [72, 73],
  [28, 81, 'strong'],
  [72, 81, 'strong'],
];

/** An invented invoice with what the model really answers (scripts/prism-example.py). */
export function PrismExample({ text }: { text: PrismContent['example'] }) {
  const { locale } = useLocale();
  const { places, printed } = example[locale];
  const answers = Object.entries(example[locale].answers) as [string, Answer[]][];
  const [field, setField] = useState(0);
  const [confirmed, setConfirmed] = useState(false);

  const answer = answers[field]![1][confirmed ? 1 : 0]!;
  const ranked = Object.entries(answer.places)
    .map(([place, p]) => ({ place: Number(place), p }))
    .sort((a, b) => b.p - a.p);
  const chosen = answer.decision === 'open' ? undefined : ranked[0]?.place;

  const number = (value: number, digits: number) =>
    value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const unit = locale === 'de' ? ' %' : '%';
  const percent = (p: number) =>
    p > 0.9995
      ? `> ${number(99.9, 1)}${unit}`
      : p < 0.0005
        ? `< ${number(0.1, 1)}${unit}`
        : `${number(p * 100, 1)}${unit}`;
  const bars = [
    ...ranked.slice(0, 4).map(({ place, p }) => ({
      name: places[place] ?? '',
      p,
      best: place === chosen,
    })),
    { name: text.none, p: answer.none, best: chosen === undefined },
  ];
  const decision = answer.decision as keyof typeof text.decisions;
  const confidence =
    answer.confidence > 0.9995 ? `> ${number(0.999, 3)}` : number(answer.confidence, 3);

  return (
    <div className="prism-panel prism-example">
      <div className="prism-paper">
        {SPOTS.map(([left, top, look], i) => {
          const place = printed[i]!;
          const p = answer.places[place] ?? 0;
          const state = place === chosen ? 'chosen' : p >= 0.005 ? 'considered' : undefined;
          return (
            <span
              key={place}
              data-look={look}
              data-state={state}
              style={{ left: `${left}%`, top: `${top}%` }}
            >
              {places[place]}
            </span>
          );
        })}
      </div>
      <div className="prism-example-side">
        <div role="group" aria-label={text.field}>
          <p className="prism-example-label">{text.field}</p>
          <div className="prism-example-fields">
            {answers.map(([name], i) => (
              <button
                key={name}
                type="button"
                className="btn"
                aria-pressed={i === field}
                onClick={() => setField(i)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <label className="prism-example-confirmed">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
          />
          {text.confirmed}
        </label>
        <ul className="prism-bars">
          {bars.map((bar, i) => (
            <li key={i} data-best={bar.best}>
              <span>{bar.name}</span>
              <span className="prism-bar" style={{ width: `${bar.p * 100}%` }} />
              <span>{percent(bar.p)}</span>
            </li>
          ))}
        </ul>
        <p className="prism-example-decision" aria-live="polite">
          {text.decision} <strong data-decision={decision}>{text.decisions[decision]}</strong>{' '}
          {text.reasons[decision](confidence, number(LIMITS[confirmed ? 1 : 0], 3))}
        </p>
      </div>
    </div>
  );
}
