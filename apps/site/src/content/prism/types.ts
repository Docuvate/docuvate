// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ReactNode } from 'react';
import type { PrismFormulaName } from '../../components/PrismFormula';

type Decision = 'accept' | 'review' | 'open';

/** One part of a section; figures and tables are numbered in the order they appear. */
export type PrismBlock =
  | { p: ReactNode }
  | { h3: string; id: string }
  | { formula: PrismFormulaName; label: string }
  | { figure: 'rays' | 'network' | 'example'; caption: ReactNode }
  | { table: { head: string[]; rows: string[][]; numeric: number[] }; caption: string }
  | { algorithm: { title: string; steps: ReactNode[] } }
  | { list: ReactNode[] }
  | { references: string[] };

export type PrismContent = {
  meta: { title: string; description: string };
  title: string;
  lead: string;
  status: string;
  model: string;
  date: string;
  abstractTitle: string;
  abstract: string;
  figureName: string;
  tableName: string;
  /** The last section holds the references and has no number. */
  sections: { id: string; heading: string; blocks: PrismBlock[] }[];
  rays: { label: string; document: string; views: [string, string, string, string] };
  network: Record<
    | 'label'
    | 'everyPlace'
    | 'features'
    | 'featuresSub'
    | 'similar'
    | 'similarSub'
    | 'units'
    | 'field'
    | 'fieldSub',
    string
  >;
  example: {
    field: string;
    confirmed: string;
    none: string;
    decision: string;
    /** Names for places whose text alone would be ambiguous. */
    placeNames: Record<number, string>;
    decisions: Record<Decision, string>;
    reasons: Record<Decision, (confidence: string) => string>;
  };
};
