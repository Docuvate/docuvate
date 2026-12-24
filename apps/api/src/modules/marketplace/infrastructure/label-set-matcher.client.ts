// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';

import { isRecord, parseNumber, parseString } from '../../../shared/domain/row-parse.js';
import { workerSecret } from '../../../shared/infrastructure/crypto/runtime-secrets.js';
import { workerApiUrl } from '../../../shared/infrastructure/worker/worker-api-path.js';
import type { LabelSetMatch } from '../domain/label-set-offer.js';
import type { LabelSetPaper } from './pg-label-set-papers.repository.js';

export interface MatchableLabelSet {
  id: string;
  labels: { name: string; description: string }[];
}

const TIMEOUT_MS = 15_000;

/** Asks the worker which label of each set fits each document. */
@Injectable()
export class LabelSetMatcherClient {
  async match(papers: LabelSetPaper[], sets: MatchableLabelSet[]): Promise<LabelSetMatch[]> {
    if (papers.length === 0 || sets.length === 0) return [];
    const base = process.env['WORKER_URL'] ?? 'http://localhost:8000';
    const response = await fetch(workerApiUrl(base, '/ml/label-sets/match'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Worker-Secret': workerSecret() },
      body: JSON.stringify({
        documents: papers.map((p) => ({
          document_id: p.documentId,
          page_ratio: p.pageRatio,
          page_count: p.pageCount,
          blocks: p.blocks,
        })),
        label_sets: sets,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Worker label set match failed: ${String(response.status)}`);
    }
    const body: unknown = await response.json();
    if (!isRecord(body) || !Array.isArray(body.matches)) return [];
    return body.matches.filter(isRecord).map((m) => ({
      documentId: parseString(m.document_id),
      setId: parseString(m.set_id),
      label: parseString(m.label),
      probability: parseNumber(m.probability, 0),
    }));
  }
}
