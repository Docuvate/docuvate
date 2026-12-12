// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto } from '@docuvate/contracts';

import { formatCalendarDate } from '../../lib/formatCustomerDate';

function resolveLocaleTag(locale: string): string {
  return locale.startsWith('de') ? 'de-DE' : 'en-US';
}

type DocumentDateDisplayStyle = 'full' | 'table';

function formatLocaleDate(raw: string, locale: string, style: DocumentDateDisplayStyle): string {
  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) {
    return raw;
  }
  const tag = resolveLocaleTag(locale);
  const hasTime = raw.includes('T');
  if (style === 'table') {
    return new Intl.DateTimeFormat(tag, { dateStyle: 'medium' }).format(new Date(parsed));
  }
  return new Intl.DateTimeFormat(
    tag,
    hasTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }
  ).format(new Date(parsed));
}

function formatCalendarDateNumeric(ymd: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) {
    return formatCalendarDate(ymd, locale);
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat(resolveLocaleTag(locale), {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(date);
}

export function documentDisplayDateParts(
  doc: Pick<DocumentDto, 'documentDate' | 'createdAt' | 'updatedAt'>,
  locale = 'de-DE',
  style: DocumentDateDisplayStyle = 'full'
): { text: string; isUploadFallback: boolean } {
  if (doc.documentDate) {
    return {
      // Table cells use one numeric format for document dates and upload dates alike.
      text:
        style === 'table'
          ? formatCalendarDateNumeric(doc.documentDate, locale)
          : formatCalendarDate(doc.documentDate, locale),
      isUploadFallback: false,
    };
  }
  return {
    text: formatLocaleDate(doc.createdAt, locale, style),
    isUploadFallback: true,
  };
}

export function documentDisplayDate(
  doc: Pick<DocumentDto, 'documentDate' | 'createdAt' | 'updatedAt'>,
  locale = 'de-DE'
): string {
  return documentDisplayDateParts(doc, locale).text;
}

export function isImageMime(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function isPdfMime(mimeType: string): boolean {
  return mimeType === 'application/pdf';
}

export function isStoredPdfPreview(doc: { mimeType: string; previewAvailable?: boolean }): boolean {
  return doc.previewAvailable === true && !isPdfMime(doc.mimeType);
}
