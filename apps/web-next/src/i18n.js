// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Texts the API refers to by key (connector descriptors, error keys). German only for now. */
import de from './i18n/de.json';

const added = new Map();

/** Texts of an extension for the keys its API sends: { 'area.errors.name': 'Text' }. */
export function addTexts(texts) {
  for (const [key, text] of Object.entries(texts ?? {})) added.set(key, text);
}

export function t(key, vars = {}) {
  const value =
    added.get(key) ??
    String(key ?? '')
      .split('.')
      .reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), de);
  if (typeof value !== 'string') return null;
  return value.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ''));
}

/** Error text for an API error (or its key), or the fallback. */
export function errorText(error, fallback) {
  return t(error?.key ?? error?.message ?? error) ?? fallback;
}

/** Why the analysis of a document failed. The API stores a code, a key or "code: detail". */
export function failureText(reason) {
  if (!reason) return undefined;
  const code = String(reason).split(':')[0].trim().split('.').at(-1);
  return (
    t('documents.extractionFailureCode.' + code) ??
    'Die Texterkennung ist fehlgeschlagen. Bitte erneut starten.'
  );
}
