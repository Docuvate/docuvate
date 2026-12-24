// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { create } from 'storybook/theming/create';
import { tokens } from '@docuvate/tokens';

/** Storybook's own frame and documentation pages in the colours of one of our themes. */
export const frameTheme = ({ scheme, colors }) =>
  create({
    base: scheme,
    brandTitle: 'Docuvate design system',
    brandUrl: './',
    fontBase: tokens.fontFamilySans,
    fontCode: tokens.fontFamilyMono,
    colorPrimary: colors['accent-fill'],
    colorSecondary: colors['accent-fill'],
    appBg: colors.bg,
    appContentBg: colors['bg-raised'],
    appPreviewBg: colors.bg,
    appBorderColor: colors.border,
    appBorderRadius: 8,
    textColor: colors.text,
    textMutedColor: colors['text-muted'],
    barBg: colors['bg-raised'],
    barTextColor: colors['text-muted'],
    barSelectedColor: colors['accent-text'],
    barHoverColor: colors['accent-text'],
    inputBg: colors.bg,
    inputBorder: colors.border,
    inputTextColor: colors.text,
    inputBorderRadius: 8,
  });
