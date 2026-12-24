// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** For the website, which is written in TypeScript. */
import type { ReactElement } from 'react';

type Option = [value: string, name: string];

export function Select(props: {
  value: string;
  set: (value: string) => void;
  options: (Option | { group: string; options: Option[] })[];
  placeholder?: string;
  disabled?: boolean;
  class?: string;
  locale?: 'de' | 'en';
  id?: string;
  'aria-label'?: string;
}): ReactElement;
