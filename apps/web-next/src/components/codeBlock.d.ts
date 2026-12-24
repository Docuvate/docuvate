// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** For the website, which is written in TypeScript. */
import type { ReactElement } from 'react';

export type CodeLine = [text: string, role: string][];

export function CodeBlock(props: {
  code: string;
  lines?: CodeLine[];
  name?: string;
  command?: boolean;
  collapsed?: boolean;
  locale?: 'de' | 'en';
}): ReactElement;
