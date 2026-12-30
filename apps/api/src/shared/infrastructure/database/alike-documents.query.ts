// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';

import { ALIKE_TEXT_CHARS, mostAlikeFirst } from '../../domain/alike-documents.js';

/** The given documents, most like `documentId` first. The caller has checked who owns them. */
export async function alikeOrder(
  client: pg.PoolClient,
  documentId: string,
  candidateIds: readonly string[]
): Promise<string[]> {
  const ids = [...new Set(candidateIds)];
  if (ids.length < 2) return ids;
  const result = await client.query<{ id: string; text: string | null }>(
    `SELECT id, left(extracted_text, $2) AS text FROM documents WHERE id = ANY($1::uuid[])`,
    [[documentId, ...ids], ALIKE_TEXT_CHARS]
  );
  const texts = new Map(result.rows.map((r) => [r.id, r.text ?? '']));
  return mostAlikeFirst(
    texts.get(documentId) ?? '',
    ids.map((id) => ({ id, text: texts.get(id) ?? '' }))
  );
}
