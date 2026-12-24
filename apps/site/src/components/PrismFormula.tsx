// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import de from '../content/prism/formulas.de.svg?no-inline';
import en from '../content/prism/formulas.en.svg?no-inline';
import sizes from '../content/prism/formula-sizes.json';
import { useLocale } from '../context/LocaleContext';

const FILES = { de, en };

export type PrismFormulaName = keyof (typeof sizes)['de'];

/** A numbered formula, drawn by scripts/render-prism-formulas.mjs. `label` is what is read aloud. */
export function PrismFormula({ name, label }: { name: PrismFormulaName; label: string }) {
  const { locale } = useLocale();
  return (
    <div className="prism-formula">
      <div className="prism-formula-body" role="img" aria-label={label} tabIndex={0}>
        {sizes[locale][name].map(([width, height], i) => (
          <svg key={i} aria-hidden="true" style={{ width: `${width}rem`, height: `${height}rem` }}>
            <use href={`${FILES[locale]}#${name}-${i}`} />
          </svg>
        ))}
      </div>
    </div>
  );
}
