// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** What people call a document (alias `d`): its title, or its file name without the extension. */
export const DOCUMENT_TITLE_SQL = String.raw`CASE
  WHEN btrim(COALESCE(d.title, '')) IN ('', d.filename)
    THEN regexp_replace(d.filename, '\.[A-Za-z0-9]{2,5}$', '')
  ELSE btrim(d.title)
END`;
