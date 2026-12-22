// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Plain JavaScript, no type checker: catch missing imports before the build does not. */
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'public/**'] },
  {
    files: ['src/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-import-assign': 'error',
      // Keeps modules small enough to read in one piece.
      'max-lines': ['error', { max: 1000, skipBlankLines: true, skipComments: true }],
    },
  },
];
