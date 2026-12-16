// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Texts the API refers to by key (connector descriptors, error keys). German only for now. */
import de from './i18n/de.json';

export function t(key, vars = {}) {
  const value = String(key ?? '').split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), de);
  if (typeof value !== 'string') return null;
  return value.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ''));
}

/** Error text for an API error key, or the fallback. */
export function errorText(key, fallback) {
  return t(key) ?? fallback;
}
