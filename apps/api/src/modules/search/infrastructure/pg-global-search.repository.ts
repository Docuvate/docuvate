// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import {
  parseDate,
  parseNumber,
  parseOptionalString,
  parseString,
  requireRecord,
} from '../../../shared/domain/row-parse.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { cosineSimilarity } from '../domain/cosine-similarity.js';
import { expandQueryTerms, MIN_QUERY_RELEVANCE_SCORE } from '../domain/expand-query-terms.js';
import type { GlobalSearchRepositoryResult } from '../domain/global-search.types.js';
import {
  buildHighlightTerms,
  highlightFuzzyMatches,
  snippetAroundMatch,
} from '../domain/highlight-fuzzy.js';
import { parseQueryScalarProbe } from '../domain/normalize-field-value.js';
import {
  normalizeSearchText,
  searchTextVariants,
  tokenizeSearchQuery,
} from '../domain/normalize-search-text.js';
import {
  idsByFusedScore,
  type RankedItem,
  reciprocalRankFusion,
  type WeightedRankedList,
} from '../domain/reciprocal-rank-fusion.js';
import type {
  ResolvedFieldFilter,
  SearchFieldDefinitionRow,
} from '../domain/resolve-field-definition.js';
import { SEARCH_LEG_WEIGHTS } from '../domain/search-leg-weights.js';
import type { TextChunkSpan } from '../domain/split-text-chunks-with-spans.js';
import {
  filterChunkFtsTermsByVocabulary,
  filterLexicalTermsByVocabularyGate,
  resolveVocabularyGatedNameProbe,
} from './chunk-fts-term-policy.js';
import { DocumentEmbeddingVectorCache } from './document-embedding-vector.cache.js';
import {
  defaultFieldLabel,
  type FieldDefinitionLookup,
  loadFieldDefinitionLookup,
} from './document-field-value-index.js';
import {
  buildChunkFtsSearchTerms,
  buildLexicalTrgmProbes,
  CHUNK_FTS_LATERAL_SQL,
} from './global-search-chunk-fts.query.js';
import {
  VOCABULARY_RELAXED_TRGM_SQL,
  VOCABULARY_SIMILARITY_FALLBACK_SQL,
  VOCABULARY_STRICT_TRGM_SQL,
} from './global-search-vocabulary.query.js';
import { queryWithWordSimilarityThreshold } from './pg-trgm-query.js';
import {
  refreshDocumentVocabularyTerms,
  releaseDocumentVocabularyTermsBatch,
} from './search-vocabulary-document-sync.js';

const TRGM_THRESHOLD = 0.45;
const WORD_SIM_THRESHOLD = 0.45;
const EXACT_TITLE_PHRASE_MIN_LENGTH = 3;
const VOCABULARY_STRICT_TRGM_THRESHOLD = 0.45;
const PER_GROUP_LIMIT = 8;
const EMBED_CANDIDATE_CAP = Number(process.env['GLOBAL_SEARCH_EMBED_CANDIDATE_CAP'] ?? 24);

const EMPTY_ID_ROWS: { id: string }[] = [];
const EMPTY_TRGM_ROWS: { id: string; score: number }[] = [];
const EMPTY_CHUNK_ROWS: { document_id: string; body: string; score: number }[] = [];

/** pg_advisory_xact_lock class id for document_text_chunks reindex (per document_id). */
const DOCUMENT_TEXT_CHUNK_INDEX_LOCK_HI = 0x44544348;

function documentTextChunkIndexLockKey(documentId: string): { high: number; low: number } {
  const hex = documentId.replace(/-/g, '');
  const low = Number.parseInt(hex.slice(0, 8), 16) | 0;
  return { high: DOCUMENT_TEXT_CHUNK_INDEX_LOCK_HI, low };
}

function escapeTsToken(term: string): string {
  return term.replace(/[&|!():*'"]/g, ' ').trim();
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted', 'AbortError');
  }
}

function buildTsQuery(terms: string[]): string | null {
  const parts = terms
    .map(escapeTsToken)
    .filter((t) => t.length >= 2)
    .map((t) => `${t}:*`);
  if (parts.length === 0) return null;
  return parts.join(' | ');
}

@Injectable()
export class PgGlobalSearchRepository {
  private readonly embeddingCache = new DocumentEmbeddingVectorCache();

  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async listFieldDefinitions(userId: string): Promise<SearchFieldDefinitionRow[]> {
    const lookup = await loadFieldDefinitionLookup(this.pool, userId);
    return [...lookup.values()].map((row) => {
      const key = row.storageKey.startsWith('global:')
        ? row.storageKey.slice('global:'.length)
        : (row.storageKey.split(':').pop() ?? row.storageKey);
      return {
        storageKey: row.storageKey,
        key,
        label: row.label,
        fieldType: row.fieldType,
      };
    });
  }

  async userHasDocumentEmbeddings(userId: string): Promise<boolean> {
    const row = await withTenantPgClient(this.pool, userId, (client) =>
      client.query<{ ok: number }>(
        `SELECT 1 AS ok
         FROM document_representation dr
         JOIN documents d ON d.id = dr.document_id
         WHERE d.user_id = $1
         LIMIT 1`,
        [userId]
      )
    );
    return row.rows.length > 0;
  }

  async indexDocumentChunks(
    userId: string,
    documentId: string,
    chunks: TextChunkSpan[],
    embeddings?: number[][],
    options?: {
      int8Vectors?: { scale: number; bytes: Buffer; binaryCode: Buffer }[];
    }
  ): Promise<void> {
    const client = await this.pool.connect();
    const lockKey = documentTextChunkIndexLockKey(documentId);
    try {
      await client.query('BEGIN');
      await client.query(`SELECT pg_advisory_xact_lock($1, $2)`, [lockKey.high, lockKey.low]);
      await client.query(`DELETE FROM document_text_chunks WHERE document_id = $1`, [documentId]);
      for (let i = 0; i < chunks.length; i += 1) {
        const chunk = chunks[i];
        const int8 = options?.int8Vectors?.[i];
        await client.query(
          `INSERT INTO document_text_chunks (
             document_id, chunk_index, body, page, char_start, char_end,
             embedding, vector_scale, vector_int8, binary_code, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, NULL, $7, $8, $9, now())`,
          [
            documentId,
            i,
            chunk.body,
            chunk.page,
            chunk.charStart,
            chunk.charEnd,
            int8?.scale ?? null,
            int8?.bytes ?? null,
            int8?.binaryCode ?? null,
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    await refreshDocumentVocabularyTerms(this.pool, userId, documentId);
  }

  async releaseDocumentVocabularyForDocuments(
    userId: string,
    documentIds: string[]
  ): Promise<void> {
    await releaseDocumentVocabularyTermsBatch(this.pool, userId, documentIds);
  }

  async findSimilarVocabularyTerms(
    userId: string,
    token: string,
    limit: number
  ): Promise<{ term: string; similarity: number }[]> {
    const variants = searchTextVariants(token);
    const probe = normalizeSearchText(variants[0] ?? token);
    const strict = await queryWithWordSimilarityThreshold<{ term: string; sim: number }>(
      this.pool,
      WORD_SIM_THRESHOLD,
      VOCABULARY_STRICT_TRGM_SQL,
      [userId, probe, limit],
      { strictWordSimilarityThreshold: VOCABULARY_STRICT_TRGM_THRESHOLD }
    );
    let result = strict;
    if (result.rows.length === 0 && probe.length >= 5) {
      result = await queryWithWordSimilarityThreshold<{ term: string; sim: number }>(
        this.pool,
        WORD_SIM_THRESHOLD,
        VOCABULARY_RELAXED_TRGM_SQL,
        [userId, probe, limit],
        { similarityThreshold: MIN_QUERY_RELEVANCE_SCORE }
      );
    }
    if (result.rows.length === 0 && probe.length >= 5) {
      result = await queryWithWordSimilarityThreshold<{ term: string; sim: number }>(
        this.pool,
        WORD_SIM_THRESHOLD,
        VOCABULARY_SIMILARITY_FALLBACK_SQL,
        [userId, probe, limit],
        { similarityThreshold: 0.25 }
      );
    }
    return result.rows.map((raw) => {
      const r = requireRecord(raw);
      return { term: parseString(r.term), similarity: parseNumber(r.sim) };
    });
  }

  async search(
    userId: string,
    rawQuery: string,
    options: {
      perGroupLimit?: number;
      includeDocuments?: boolean;
      includeFolders?: boolean;
      includeLabels?: boolean;
      queryVector?: number[];
      embedFullScan?: boolean;
      fieldFilters?: ResolvedFieldFilter[];
      abortSignal?: AbortSignal;
    }
  ): Promise<GlobalSearchRepositoryResult> {
    throwIfAborted(options.abortSignal);
    const perGroup = options.perGroupLimit ?? PER_GROUP_LIMIT;
    const q = rawQuery.trim();
    const queryTokens = tokenizeSearchQuery(q);
    const { expanded, queryRelevance } = await expandQueryTerms(q, (token, limit) =>
      this.findSimilarVocabularyTerms(userId, token, limit)
    );
    throwIfAborted(options.abortSignal);
    const variantQueries = [...new Set([...searchTextVariants(q), ...expanded])].filter(Boolean);
    const highlightTerms = buildHighlightTerms(queryTokens, expanded);
    const lexicalTsTerms = await filterLexicalTermsByVocabularyGate(
      this.pool,
      userId,
      [...queryTokens, ...expanded].map((term) => normalizeSearchText(term))
    );
    const tsQuery = buildTsQuery(lexicalTsTerms);

    let documentTotal = 0;
    let folderTotal = 0;
    let labelTotal = 0;
    const documents: GlobalSearchRepositoryResult['documents'] = [];
    const folders: GlobalSearchRepositoryResult['folders'] = [];
    const labels: GlobalSearchRepositoryResult['labels'] = [];

    const fieldFilters = options.fieldFilters ?? [];
    if (options.includeDocuments !== false && (q.length > 0 || fieldFilters.length > 0)) {
      const docResult = await this.searchDocuments(
        userId,
        q,
        variantQueries,
        expanded,
        tsQuery,
        queryTokens,
        highlightTerms,
        perGroup,
        options.queryVector,
        options.embedFullScan === true,
        fieldFilters,
        queryRelevance,
        options.abortSignal
      );
      documents.push(...docResult.items);
      documentTotal = docResult.total;
    }

    if (options.includeFolders && q.length > 0) {
      const folderRows = await this.searchFolders(userId, q, variantQueries, queryTokens, perGroup);
      folders.push(...folderRows.items);
      folderTotal = folderRows.items.length;
    }
    if (options.includeLabels && q.length > 0) {
      const labelRows = await this.searchLabels(userId, q, variantQueries, queryTokens, perGroup);
      labels.push(...labelRows.items);
      labelTotal = labelRows.items.length;
    }

    return {
      documents,
      folders,
      labels,
      expandedTerms: expanded,
      documentTotal,
      folderTotal,
      labelTotal,
    };
  }

  /**
   * Title legs: documents whose title equals the query, and documents whose title contains it as
   * a phrase, each ranked by title similarity. Case-insensitive; uses the same variants as the
   * other legs (e.g. German folding). Phrase containment needs a query of at least
   * EXACT_TITLE_PHRASE_MIN_LENGTH characters so that one or two letters do not boost every title
   * that contains them.
   */
  private async rankDocumentsByTitleMatch(
    userId: string,
    q: string
  ): Promise<{ exact: RankedItem[]; phrase: RankedItem[] }> {
    const variants = searchTextVariants(q).map((variant) => variant.toLowerCase());
    const primaryVariant = variants.at(0);
    if (primaryVariant === undefined) {
      return { exact: [], phrase: [] };
    }
    const { rows } = await this.pool.query<{ id: string; is_exact: boolean }>(
      `SELECT d.id, lower(btrim(d.title)) = ANY($2::text[]) AS is_exact
       FROM documents d
       WHERE d.user_id = $1
         AND EXISTS (
           SELECT 1
           FROM unnest($2::text[]) AS v(term)
           WHERE lower(btrim(d.title)) = v.term
              OR (char_length(v.term) >= $4 AND strpos(lower(d.title), v.term) > 0)
         )
       ORDER BY is_exact DESC, similarity(lower(d.title), $3::text) DESC, d.updated_at DESC
       LIMIT 20`,
      [userId, variants, primaryVariant, EXACT_TITLE_PHRASE_MIN_LENGTH]
    );
    const exact = rows.filter((row) => row.is_exact);
    const phrase = rows.filter((row) => !row.is_exact);
    const toRanks = (list: { id: string }[]): RankedItem[] =>
      list.map((row, i) => ({ id: row.id, rank: i + 1 }));
    return { exact: toRanks(exact), phrase: toRanks(phrase) };
  }

  /**
   * Of the given documents those that contain the query as typed. All get the same rank: the leg
   * separates them from documents that share only some words and leaves their own order alone.
   */
  private async findLiteralMatches(
    userId: string,
    q: string,
    documentIds: string[]
  ): Promise<RankedItem[]> {
    const variants = searchTextVariants(q)
      .map((variant) => variant.toLowerCase())
      .filter((variant) => variant.length >= EXACT_TITLE_PHRASE_MIN_LENGTH);
    if (variants.length === 0 || documentIds.length === 0) return [];
    const { rows } = await this.pool.query<{ id: string }>(
      `SELECT d.id
       FROM documents d
       WHERE d.user_id = $1
         AND d.id = ANY($2::uuid[])
         AND EXISTS (
           SELECT 1
           FROM unnest($3::text[]) AS v(term)
           WHERE strpos(lower(d.title), v.term) > 0
              OR strpos(lower(d.filename), v.term) > 0
              OR strpos(lower(d.extracted_text), v.term) > 0
              OR EXISTS (
                SELECT 1 FROM document_field_values f
                WHERE f.document_id = d.id AND strpos(lower(f.value_text), v.term) > 0
              )
         )`,
      [userId, documentIds, variants]
    );
    return rows.map((row) => ({ id: row.id, rank: 1 }));
  }

  private async searchDocuments(
    userId: string,
    q: string,
    variantQueries: string[],
    expandedTerms: string[],
    tsQuery: string | null,
    queryTokens: string[],
    highlightTerms: string[],
    limit: number,
    queryVector?: number[],
    embedFullScan = false,
    fieldFilters: ResolvedFieldFilter[] = [],
    queryRelevance = 0,
    abortSignal?: AbortSignal
  ): Promise<{ items: GlobalSearchRepositoryResult['documents']; total: number }> {
    throwIfAborted(abortSignal);
    const lexicalTrgmProbes = await filterLexicalTermsByVocabularyGate(
      this.pool,
      userId,
      buildLexicalTrgmProbes(queryTokens, expandedTerms)
    );
    const chunkFtsTerms = await filterChunkFtsTermsByVocabulary(
      this.pool,
      userId,
      buildChunkFtsSearchTerms(queryTokens)
    );
    const probe = lexicalTrgmProbes[0] ?? normalizeSearchText(queryTokens[0] ?? q);
    const chunkSnippets = new Map<string, string>();
    const fieldLeg = await this.searchFieldValueLeg(
      userId,
      q,
      queryTokens,
      probe,
      fieldFilters,
      lexicalTrgmProbes
    );

    const titleMatchPromise = this.rankDocumentsByTitleMatch(userId, q);

    const ftsPromise = tsQuery
      ? this.pool.query<{ id: string }>(
          `SELECT d.id
           FROM documents d
           WHERE d.user_id = $1
             AND d.search_vector @@ to_tsquery('simple', $2)
           ORDER BY ts_rank_cd(d.search_vector, to_tsquery('simple', $2)) DESC
           LIMIT 40`,
          [userId, tsQuery]
        )
      : Promise.resolve({ rows: EMPTY_ID_ROWS });

    const trgmPromise =
      lexicalTrgmProbes.length > 0
        ? queryWithWordSimilarityThreshold<{ id: string; score: number }>(
            this.pool,
            WORD_SIM_THRESHOLD,
            `SELECT d.id,
                    (
                      SELECT MAX(GREATEST(
                        word_similarity(p.token, d.title),
                        word_similarity(p.token, d.filename),
                        similarity(d.title, p.token),
                        similarity(d.filename, p.token)
                      ))
                      FROM unnest($2::text[]) AS p(token)
                      WHERE p.token <% d.title
                         OR d.title %> p.token
                         OR p.token <% d.filename
                         OR d.filename %> p.token
                    ) AS score
             FROM documents d
             WHERE d.user_id = $1
               AND EXISTS (
                 SELECT 1
                 FROM unnest($2::text[]) AS p(token)
                 WHERE p.token <% d.title
                    OR d.title %> p.token
                    OR p.token <% d.filename
                    OR d.filename %> p.token
               )
             ORDER BY score DESC NULLS LAST
             LIMIT 32`,
            [userId, lexicalTrgmProbes]
          )
        : Promise.resolve({ rows: EMPTY_TRGM_ROWS });

    const chunkFtsPromise =
      chunkFtsTerms.length > 0
        ? this.pool.query<{ document_id: string; body: string; score: number }>(
            CHUNK_FTS_LATERAL_SQL,
            [userId, chunkFtsTerms]
          )
        : Promise.resolve({ rows: EMPTY_CHUNK_ROWS });

    const [titleMatch, fts, trgm, chunks] = await Promise.all([
      titleMatchPromise,
      ftsPromise,
      trgmPromise,
      chunkFtsPromise,
    ]);
    throwIfAborted(abortSignal);

    const ftsList: RankedItem[] = fts.rows.map((row, i) => ({ id: row.id, rank: i + 1 }));
    const trgmTitleList: RankedItem[] = trgm.rows.map((row, i) => ({ id: row.id, rank: i + 1 }));
    const chunkFtsList: RankedItem[] = chunks.rows.map((row, i) => ({
      id: row.document_id,
      rank: i + 1,
    }));
    for (const row of chunks.rows) {
      if (!chunkSnippets.has(row.document_id)) {
        chunkSnippets.set(row.document_id, row.body);
      }
    }

    const lexicalLegs: WeightedRankedList[] = [
      { items: titleMatch.exact, weight: SEARCH_LEG_WEIGHTS.exactTitle },
      { items: titleMatch.phrase, weight: SEARCH_LEG_WEIGHTS.titlePhrase },
      { items: ftsList, weight: SEARCH_LEG_WEIGHTS.fullText },
      { items: trgmTitleList, weight: SEARCH_LEG_WEIGHTS.titleTrigram },
      { items: chunkFtsList, weight: SEARCH_LEG_WEIGHTS.chunkFullText },
      { items: fieldLeg.ranks, weight: SEARCH_LEG_WEIGHTS.fieldValue },
    ];
    lexicalLegs.push({
      items: await this.findLiteralMatches(
        userId,
        q,
        idsByFusedScore(reciprocalRankFusion(lexicalLegs))
      ),
      weight: SEARCH_LEG_WEIGHTS.literal,
    });
    let fused = reciprocalRankFusion(lexicalLegs);

    if (
      fieldFilters.length === 0 &&
      queryRelevance < MIN_QUERY_RELEVANCE_SCORE &&
      titleMatch.exact.length === 0 &&
      titleMatch.phrase.length === 0 &&
      ftsList.length === 0 &&
      trgmTitleList.length === 0 &&
      chunkFtsList.length === 0 &&
      fieldLeg.ranks.length === 0
    ) {
      return { items: [], total: 0 };
    }

    if (queryVector && queryVector.length > 0) {
      const lexicalCandidates = idsByFusedScore(fused).slice(
        0,
        embedFullScan ? 10_000 : EMBED_CANDIDATE_CAP
      );
      const vectorRanks = await this.rankDocumentsByEmbedding(
        userId,
        queryVector,
        30,
        embedFullScan ? null : lexicalCandidates
      );
      // The embedding is one more leg next to the lexical legs, not a peer of all of them.
      fused = reciprocalRankFusion([
        ...lexicalLegs,
        { items: vectorRanks, weight: SEARCH_LEG_WEIGHTS.embedding },
      ]);
    }

    const rankedIds = idsByFusedScore(fused).slice(0, Math.max(limit, 50));

    if (rankedIds.length === 0) {
      return { items: [], total: 0 };
    }

    const details = await this.pool.query(
      `SELECT d.id, d.title, d.filename, d.extracted_text,
              to_char(d.document_date, 'YYYY-MM-DD') AS document_date, d.updated_at,
              f.name AS folder_name
       FROM documents d
       LEFT JOIN folders f ON f.id = d.folder_id
       WHERE d.user_id = $1 AND d.id = ANY($2::uuid[])
       ORDER BY array_position($2::uuid[], d.id)`,
      [userId, rankedIds]
    );

    const byId = new Map<string, Record<string, unknown>>();
    for (const raw of details.rows) {
      const row = requireRecord(raw);
      byId.set(parseString(row.id), row);
    }
    const items: GlobalSearchRepositoryResult['documents'] = [];
    for (const id of rankedIds.slice(0, limit)) {
      const row = byId.get(id);
      if (!row) continue;
      const title = parseString(row.title ?? '');
      const filename = parseString(row.filename ?? '');
      const extracted = parseString(row.extracted_text ?? '');
      const fieldHit = fieldLeg.snippets.get(id);
      const snippetSource = fieldHit
        ? fieldHit.valueText
        : (chunkSnippets.get(id) ?? (extracted.slice(0, 240) || title));
      const titleHighlightSpans = highlightFuzzyMatches(title, highlightTerms);
      const sourceHighlightSpans = highlightFuzzyMatches(snippetSource, highlightTerms);
      const snippet = snippetAroundMatch(snippetSource, sourceHighlightSpans);
      const snippetHighlightSpans = highlightFuzzyMatches(snippet, highlightTerms);
      items.push({
        id,
        title,
        filename,
        extractedText: extracted,
        folderPath: parseOptionalString(row.folder_name),
        labelNames: [],
        documentDate: parseOptionalString(row.document_date),
        updatedAt: parseDate(row.updated_at).toISOString(),
        snippetText: snippet,
        matchedFieldLabel: fieldHit?.fieldLabel ?? null,
        highlightSpans: titleHighlightSpans,
        snippetHighlightSpans,
        score: fused.get(id) ?? 0,
      });
    }

    return { items, total: rankedIds.length };
  }

  private async searchFieldValueLeg(
    userId: string,
    q: string,
    queryTokens: string[],
    probe: string,
    fieldFilters: ResolvedFieldFilter[],
    trgmProbes: string[] = []
  ): Promise<{
    ranks: RankedItem[];
    snippets: Map<string, { fieldLabel: string; valueText: string }>;
  }> {
    const snippets = new Map<string, { fieldLabel: string; valueText: string }>();
    const scored = new Map<string, number>();

    const literal = q.trim().toLowerCase();
    const register = (documentId: string, fieldLabel: string, valueText: string, score: number) => {
      // The value that holds the whole query explains the hit better than one that shares a word.
      const whole =
        literal.length >= EXACT_TITLE_PHRASE_MIN_LENGTH &&
        valueText.toLowerCase().includes(literal);
      const boosted = whole ? 5 : score >= 0.999 ? Math.max(score, 4) : score;
      const prev = scored.get(documentId) ?? 0;
      if (boosted >= prev) {
        scored.set(documentId, boosted);
        snippets.set(documentId, { fieldLabel, valueText });
      }
    };

    const textProbes = new Set<string>(trgmProbes);
    if (probe.length >= 3) textProbes.add(probe);
    for (const token of queryTokens) {
      const t = normalizeSearchText(token);
      if (t.length >= 3) textProbes.add(t);
    }
    const gatedFieldProbes = await filterLexicalTermsByVocabularyGate(
      this.pool,
      userId,
      [...textProbes].map((textProbe) => normalizeSearchText(textProbe))
    );

    const textQueries: Promise<{
      rows: {
        document_id: string;
        field_storage_key: string;
        value_text: string;
        score: number;
      }[];
    }>[] = [];
    for (const textProbe of gatedFieldProbes) {
      textQueries.push(
        queryWithWordSimilarityThreshold(
          this.pool,
          WORD_SIM_THRESHOLD,
          `SELECT v.document_id, v.field_storage_key, v.value_text,
                  GREATEST(
                    word_similarity($2::text, v.value_text_norm),
                    word_similarity($2::text, v.value_text)
                  ) AS score
           FROM document_field_values v
           JOIN documents fd ON fd.id = v.document_id
           WHERE fd.user_id = $1
             AND v.value_text_norm IS NOT NULL
             AND (
               $2::text <% v.value_text_norm
               OR v.value_text_norm %> $2::text
               OR $2::text <% v.value_text
               OR v.value_text %> $2::text
             )
           ORDER BY score DESC
           LIMIT 32`,
          [userId, textProbe]
        )
      );
    }

    const freeScalar = fieldFilters.length === 0 ? parseQueryScalarProbe(q) : null;
    if (freeScalar?.numeric != null) {
      textQueries.push(
        this.pool.query(
          `SELECT v.document_id, v.field_storage_key, v.value_text, 1::float8 AS score
           FROM document_field_values v
           JOIN documents fd ON fd.id = v.document_id
           WHERE fd.user_id = $1
             AND v.value_numeric IS NOT NULL
             AND v.value_numeric = $2`,
          [userId, freeScalar.numeric]
        )
      );
    }
    // Digit-prefix on amount/number fields: query "1234" matches stored "1.234,56".
    if (freeScalar && freeScalar.digits.length >= 3) {
      textQueries.push(
        this.pool.query(
          `SELECT v.document_id, v.field_storage_key, v.value_text, 0.95::float8 AS score
           FROM document_field_values v
           JOIN documents fd ON fd.id = v.document_id
           WHERE fd.user_id = $1
             AND v.value_numeric IS NOT NULL
             AND regexp_replace(v.value_text, '[^0-9]', '', 'g') LIKE $2 || '%'`,
          [userId, freeScalar.digits]
        )
      );
    }
    if (freeScalar?.dateIso) {
      textQueries.push(
        this.pool.query(
          `SELECT v.document_id, v.field_storage_key, v.value_text, 1::float8 AS score
           FROM document_field_values v
           JOIN documents fd ON fd.id = v.document_id
           WHERE fd.user_id = $1
             AND v.value_date IS NOT NULL
             AND v.value_date = $2::date`,
          [userId, freeScalar.dateIso]
        )
      );
    }

    for (const filter of fieldFilters) {
      const scalar = parseQueryScalarProbe(filter.valueRaw);
      if (scalar.numeric != null) {
        textQueries.push(
          this.pool.query(
            `SELECT v.document_id, v.field_storage_key, v.value_text, 1::float8 AS score
             FROM document_field_values v
             JOIN documents fd ON fd.id = v.document_id
             WHERE fd.user_id = $1
               AND v.value_numeric IS NOT NULL
               AND v.value_numeric = $2
               AND v.field_storage_key = ANY($3::text[])`,
            [userId, scalar.numeric, filter.storageKeys]
          )
        );
      }
      if (scalar.digits.length >= 3) {
        textQueries.push(
          this.pool.query(
            `SELECT v.document_id, v.field_storage_key, v.value_text, 0.95::float8 AS score
             FROM document_field_values v
             JOIN documents fd ON fd.id = v.document_id
             WHERE fd.user_id = $1
               AND v.value_numeric IS NOT NULL
               AND v.field_storage_key = ANY($3::text[])
               AND regexp_replace(v.value_text, '[^0-9]', '', 'g') LIKE $2 || '%'`,
            [userId, scalar.digits, filter.storageKeys]
          )
        );
      }
      if (scalar.dateIso) {
        textQueries.push(
          this.pool.query(
            `SELECT v.document_id, v.field_storage_key, v.value_text, 1::float8 AS score
             FROM document_field_values v
             JOIN documents fd ON fd.id = v.document_id
             WHERE fd.user_id = $1
               AND v.value_date IS NOT NULL
               AND v.value_date = $2::date
               AND ($3::text[] IS NULL OR v.field_storage_key = ANY($3::text[]))`,
            [userId, scalar.dateIso, filter.storageKeys]
          )
        );
      } else if (scalar.numeric == null && scalar.textProbe.length >= 2) {
        textQueries.push(
          this.pool.query(
            `SELECT v.document_id, v.field_storage_key, v.value_text,
                    GREATEST(
                      word_similarity($3::text, v.value_text_norm),
                      word_similarity($3::text, v.value_text)
                    ) AS score
             FROM document_field_values v
             JOIN documents fd ON fd.id = v.document_id
             WHERE fd.user_id = $1
               AND v.value_text_norm IS NOT NULL
               AND v.field_storage_key = ANY($2::text[])
               AND (
                 $3::text <% v.value_text_norm
                 OR v.value_text_norm %> $3::text
               )
             ORDER BY score DESC
             LIMIT 32`,
            [userId, filter.storageKeys, scalar.textProbe]
          )
        );
      }
    }

    const [results, definitions] = await Promise.all([
      Promise.all(textQueries),
      textQueries.length > 0
        ? loadFieldDefinitionLookup(this.pool, userId)
        : Promise.resolve(new Map<string, FieldDefinitionLookup>()),
    ]);
    for (const result of results) {
      for (const raw of result.rows) {
        const row = requireRecord(raw);
        const storageKey = parseString(row.field_storage_key);
        register(
          parseString(row.document_id),
          definitions.get(storageKey)?.label ?? defaultFieldLabel(storageKey),
          parseString(row.value_text),
          parseNumber(row.score, 0)
        );
      }
    }

    const ranks: RankedItem[] = [...scored.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id], index) => ({ id, rank: index + 1 }));

    return { ranks, snippets };
  }

  private async searchFolders(
    userId: string,
    q: string,
    variantQueries: string[],
    queryTokens: string[],
    limit: number
  ): Promise<{ items: GlobalSearchRepositoryResult['folders'] }> {
    const probe = await resolveVocabularyGatedNameProbe(this.pool, userId, variantQueries[0] ?? q);
    if (probe === null) {
      return { items: [] };
    }
    const result = await this.pool.query(
      `SELECT f.id, f.name,
              COUNT(d.id)::int AS document_count,
              similarity(f.name, $2) AS score
       FROM folders f
       LEFT JOIN documents d ON d.folder_id = f.id AND d.user_id = f.user_id
       WHERE f.user_id = $1
         AND (
           unaccent(lower(f.name)) % unaccent(lower($2::text))
           OR similarity(unaccent(lower(f.name)), unaccent(lower($2::text))) > $3
         )
       GROUP BY f.id
       ORDER BY score DESC
       LIMIT $4`,
      [userId, probe, TRGM_THRESHOLD, limit]
    );
    return {
      items: result.rows.map((raw) => {
        const row = requireRecord(raw);
        const name = parseString(row.name);
        return {
          id: parseString(row.id),
          name,
          path: name,
          documentCount: parseNumber(row.document_count, 0),
          highlightSpans: highlightFuzzyMatches(name, queryTokens),
          score: parseNumber(row.score, 0),
        };
      }),
    };
  }

  private async searchLabels(
    userId: string,
    q: string,
    variantQueries: string[],
    queryTokens: string[],
    limit: number
  ): Promise<{ items: GlobalSearchRepositoryResult['labels'] }> {
    const probe = await resolveVocabularyGatedNameProbe(this.pool, userId, variantQueries[0] ?? q);
    if (probe === null) {
      return { items: [] };
    }
    const result = await this.pool.query(
      `SELECT t.id, t.name, t.color,
              COUNT(dt.document_id)::int AS document_count,
              similarity(t.name, $2) AS score
       FROM tags t
       LEFT JOIN document_tags dt ON dt.tag_id = t.id
       WHERE t.user_id = $1
         AND (
           unaccent(lower(t.name)) % unaccent(lower($2::text))
           OR similarity(unaccent(lower(t.name)), unaccent(lower($2::text))) > $3
         )
       GROUP BY t.id
       ORDER BY score DESC
       LIMIT $4`,
      [userId, probe, TRGM_THRESHOLD, limit]
    );
    return {
      items: result.rows.map((raw) => {
        const row = requireRecord(raw);
        const name = parseString(row.name);
        return {
          id: parseString(row.id),
          name,
          color: parseOptionalString(row.color),
          documentCount: parseNumber(row.document_count, 0),
          highlightSpans: highlightFuzzyMatches(name, queryTokens),
          score: parseNumber(row.score, 0),
        };
      }),
    };
  }

  /** JSONB embeddings + in-process cosine (ADR 016). Bounded to lexical candidates unless full scan. */
  async rankDocumentsByEmbedding(
    userId: string,
    queryVector: number[],
    limit: number,
    candidateDocumentIds: string[] | null
  ): Promise<RankedItem[]> {
    const vectors = await this.embeddingCache.loadForDocuments(
      this.pool,
      userId,
      candidateDocumentIds
    );
    const scored = [...vectors.entries()]
      .map(([id, vector]) => ({
        id,
        score: cosineSimilarity(queryVector, vector),
      }))
      .filter((r) => r.score > 0.25)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return scored.map((r, i) => ({ id: r.id, rank: i + 1 }));
  }
}
