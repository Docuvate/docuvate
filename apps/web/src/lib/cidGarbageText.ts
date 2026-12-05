// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

const CID_TOKEN_RE = /\(cid:\d+\)/gi;

/** True when extracted text still carries PDF CID placeholders (broken text layer). */
export function textHasCidGarbage(text: string | null | undefined): boolean {
  if (!text) return false;
  const hits = text.match(CID_TOKEN_RE);
  return (hits?.length ?? 0) >= 3;
}

export function cellLooksLikeCidGarbage(text: string | null | undefined): boolean {
  if (!text) return false;
  return /\(cid:\d+\)/i.test(text);
}
