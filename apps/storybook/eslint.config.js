// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import web from '@docuvate/web-next/eslint.config.mjs';

// The rules of the web app, for the stories.
export default [
  { ignores: ['dist/**'] },
  { ...web[1], files: ['**/*.js', '**/*.mjs', '.storybook/*.js'] },
];
