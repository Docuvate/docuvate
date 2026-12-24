// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import tagSlugs from '../generated/api-tags.json';
import type { SiteLocale } from './routes';

/** The same place of the API reference in another language; also resolves former group names. */
export function localizeApiHash(hash: string, locale: SiteLocale): string {
  const match = /^#tag\/([^/]+)(.*)$/.exec(hash);
  if (!match?.[1]) return hash;
  let group = match[1];
  try {
    group = decodeURIComponent(group);
  } catch {
    return hash;
  }
  // a name of this language wins, because one language's name can be another group's identifier
  const entry =
    tagSlugs.find((tag) => tag[locale] === group) ??
    tagSlugs.find((tag) => tag.de === group || tag.en === group) ??
    tagSlugs.find((tag) => tag.id === group);
  if (!entry || entry[locale] === group) return hash;
  return `#tag/${entry[locale]}${match[2] ?? ''}`;
}
