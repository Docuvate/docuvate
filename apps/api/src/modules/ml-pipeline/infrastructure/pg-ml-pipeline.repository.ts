// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  MlCandidateMode,
  MlFieldSuggestionDto,
  MlFrameworkPreset,
  MlProfileDto,
  MlShadowStatsDto,
} from '@docuvate/contracts';
import { canonicalFieldName, ML_FRAMEWORK_PRESETS, ML_SLOT_IDS } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import {
  EXAMPLE_CANDIDATES_PER_FIELD,
  pickPerField,
} from '../../../shared/domain/alike-documents.js';
import type { ConfirmedFieldValue } from '../../../shared/domain/ports.js';
import {
  parseEnum,
  parseNumber,
  parseOptionalDate,
  parseOptionalNumber,
  parseOptionalString,
  parseString,
  requireRecord,
} from '../../../shared/domain/row-parse.js';
import { alikeOrder } from '../../../shared/infrastructure/database/alike-documents.query.js';
import { withTenantPgClient } from '../../../shared/infrastructure/database/tenant-pg.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { legacyBindings, type ResolvedBinding } from '../domain/ml-pipeline.js';

export interface MlState {
  activeRevision: number;
  candidateRevision: number | null;
  candidateMode: MlCandidateMode;
  version: number;
}

export interface StoredProfile extends MlProfileDto {
  bindings: ResolvedBinding[];
}

export interface MlRunWrite {
  documentId: string;
  userId: string;
  revision: number;
  stage: 'active' | 'shadow' | 'review' | 'fallback';
  implementationId: string;
  artifactDigest: string | null;
  reason: string | null;
  fieldsTotal: number;
  accepted: number;
  review: number;
  durationMs: number;
}

export type MlSuggestionWrite = Omit<MlFieldSuggestionDto, 'id'>;

const PROFILE_LIMIT = 50;

function mode(value: unknown): MlCandidateMode {
  return value === 'shadow' || value === 'review' ? value : 'off';
}

function legacyProfile(): StoredProfile {
  return { revision: 0, preset: 'legacy', note: '', createdAt: null, bindings: legacyBindings() };
}

function suggestionRow(raw: unknown): MlFieldSuggestionDto {
  const row = requireRecord(raw);
  return {
    id: parseString(row.id),
    fieldKey: parseString(row.field_key),
    value: parseString(row.value_text),
    confidence: parseNumber(row.confidence),
    page: parseNumber(row.page),
    bbox: [parseNumber(row.x0), parseNumber(row.y0), parseNumber(row.x1), parseNumber(row.y1)],
    revision: parseNumber(row.revision),
    implementationId: parseString(row.implementation_id),
  };
}

@Injectable()
export class PgMlPipelineRepository {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async readState(): Promise<MlState> {
    const result = await this.pool.query<Record<string, unknown>>(
      `SELECT active_revision, candidate_revision, candidate_mode, version
         FROM ml_pipeline_state WHERE id = 1`
    );
    const row: Record<string, unknown> = result.rows[0] ?? {};
    return {
      activeRevision: parseNumber(row.active_revision, 0),
      candidateRevision: parseOptionalNumber(row.candidate_revision),
      candidateMode: mode(row.candidate_mode),
      version: parseNumber(row.version, 0),
    };
  }

  /** Newest revisions first, always ending with the built-in Legacy revision 0. */
  async listProfiles(): Promise<StoredProfile[]> {
    const state = await this.readState();
    const rows = await this.pool.query<{ revision: number }>(
      `SELECT revision FROM ml_pipeline_profiles
        WHERE revision IN (SELECT revision FROM ml_pipeline_profiles ORDER BY revision DESC LIMIT $1)
           OR revision = ANY($2::int[])
        ORDER BY revision DESC`,
      [PROFILE_LIMIT, [state.activeRevision, state.candidateRevision ?? 0]]
    );
    const profiles = await Promise.all(rows.rows.map((r) => this.findProfile(r.revision)));
    return [...profiles.filter((p): p is StoredProfile => p !== null), legacyProfile()];
  }

  async findProfile(revision: number): Promise<StoredProfile | null> {
    if (revision === 0) return legacyProfile();
    const profile = await this.pool.query<Record<string, unknown>>(
      `SELECT revision, preset, note, created_at FROM ml_pipeline_profiles WHERE revision = $1`,
      [revision]
    );
    const head = profile.rows.at(0);
    if (!head) return null;
    const bindings = await this.pool.query<Record<string, unknown>>(
      `SELECT slot_id, implementation_id, artifact_id, artifact_digest, encoder_space_id,
              is_override
         FROM ml_pipeline_bindings WHERE revision = $1 ORDER BY slot_id`,
      [revision]
    );
    return {
      revision,
      preset: parseEnum(head.preset, ML_FRAMEWORK_PRESETS, 'legacy'),
      note: parseString(head.note),
      createdAt: parseOptionalDate(head.created_at)?.toISOString() ?? null,
      bindings: bindings.rows.map((b) => ({
        slotId: parseEnum(b.slot_id, ML_SLOT_IDS, 'schema-field-ranker'),
        implementationId: parseString(b.implementation_id),
        artifactId: parseOptionalString(b.artifact_id),
        artifactDigest: parseOptionalString(b.artifact_digest),
        encoderSpaceId: parseOptionalString(b.encoder_space_id),
        isOverride: b.is_override === true,
      })),
    };
  }

  async insertProfile(
    preset: MlFrameworkPreset,
    note: string,
    bindings: readonly ResolvedBinding[],
    createdBy: string
  ): Promise<number> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const inserted = await client.query<{ revision: number }>(
        `INSERT INTO ml_pipeline_profiles (preset, note, created_by)
         VALUES ($1, $2, $3) RETURNING revision`,
        [preset, note, createdBy]
      );
      const revision = inserted.rows.at(0)?.revision;
      if (revision === undefined) throw new Error('profile insert returned no revision');
      for (const b of bindings) {
        await client.query(
          `INSERT INTO ml_pipeline_bindings (revision, slot_id, implementation_id, artifact_id,
             artifact_digest, encoder_space_id, is_override)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            revision,
            b.slotId,
            b.implementationId,
            b.artifactId,
            b.artifactDigest,
            b.encoderSpaceId,
            b.isOverride,
          ]
        );
      }
      await client.query('COMMIT');
      return revision;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /** False when someone else changed the state since `expectedVersion` was read. */
  async updateState(
    next: Omit<MlState, 'version'>,
    expectedVersion: number,
    userId: string
  ): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE ml_pipeline_state
          SET active_revision = $1, candidate_revision = $2, candidate_mode = $3,
              version = version + 1, updated_by = $4, updated_at = now()
        WHERE id = 1 AND version = $5`,
      [next.activeRevision, next.candidateRevision, next.candidateMode, userId, expectedVersion]
    );
    return (result.rowCount ?? 0) === 1;
  }

  async insertRun(run: MlRunWrite): Promise<void> {
    await this.pool.query(
      `INSERT INTO document_ml_runs (document_id, user_id, revision, stage, implementation_id,
         artifact_digest, reason, fields_total, accepted, review, duration_ms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        run.documentId,
        run.userId,
        run.revision,
        run.stage,
        run.implementationId,
        run.artifactDigest,
        run.reason,
        run.fieldsTotal,
        run.accepted,
        run.review,
        run.durationMs,
      ]
    );
  }

  /** Installation-wide aggregates; contains no document or user identifiers. */
  async runStats(): Promise<MlShadowStatsDto[]> {
    const result = await this.pool.query<Record<string, unknown>>(
      `SELECT revision, stage, count(*) AS runs, sum(fields_total) AS fields,
              sum(accepted) AS accepted, sum(review) AS review, avg(duration_ms) AS avg_ms
         FROM document_ml_runs
        GROUP BY revision, stage
        ORDER BY revision DESC, stage`
    );
    return result.rows.map((r) => ({
      revision: parseNumber(r.revision),
      stage: parseString(r.stage),
      runs: parseNumber(r.runs),
      fields: parseNumber(r.fields),
      accepted: parseNumber(r.accepted),
      review: parseNumber(r.review),
      avgDurationMs: Math.round(parseNumber(r.avg_ms)),
    }));
  }

  /**
   * Confirmed or corrected values with the box a person pointed at, per field, from other
   * documents of the same user, those most like this one first. Feedback without a stored box is
   * not used.
   */
  async exemplars(
    userId: string,
    keys: readonly string[],
    excludeDocumentId: string,
    perField: number
  ): Promise<ConfirmedFieldValue[]> {
    const names = new Map(keys.map((key) => [canonicalFieldName(key), key]));
    if (names.size === 0) return [];
    return withTenantPgClient(this.pool, userId, async (client) => {
      const examples = await client.query<Record<string, unknown>>(
        `SELECT name, document_id, value, page, x0, y0, x1, y1
           FROM (
             SELECT e.*, row_number() OVER (PARTITION BY name, document_id ORDER BY at DESC) AS doc_rn,
                    dense_rank() OVER (PARTITION BY name ORDER BY at DESC, document_id) AS rn
               FROM (
                 SELECT n.name, c.document_id, c.value_text AS value, c.confirmed_at AS at,
                        p.page, p.x0, p.y0, p.x1, p.y1
                   FROM extraction_field_confirmations c
                   JOIN extraction_field_names n ON n.id = c.field_name_id
                   JOIN extraction_field_feedback_positions p ON p.confirmation_id = c.id
                  WHERE c.user_id = $1
                 UNION ALL
                 SELECT n.name, c.document_id, c.new_value, c.created_at,
                        p.page, p.x0, p.y0, p.x1, p.y1
                   FROM extraction_field_corrections c
                   JOIN extraction_field_names n ON n.id = c.field_name_id
                   JOIN extraction_field_feedback_positions p ON p.correction_id = c.id
                  WHERE c.user_id = $1
               ) e
               JOIN documents d ON d.id = e.document_id AND d.user_id = $1
              WHERE e.name = ANY($2::text[]) AND e.document_id <> $3::uuid
                AND btrim(e.value) <> '' AND e.x0 IS NOT NULL
           ) ranked
          WHERE doc_rn = 1 AND rn <= $4`,
        [userId, [...names.keys()], excludeDocumentId, EXAMPLE_CANDIDATES_PER_FIELD]
      );
      if (examples.rows.length === 0) return [];
      const chosen = pickPerField(
        examples.rows,
        await alikeOrder(
          client,
          excludeDocumentId,
          examples.rows.map((r) => parseString(r.document_id))
        ),
        perField,
        { field: (r) => parseString(r.name), document: (r) => parseString(r.document_id) }
      );
      const ids = [...new Set(chosen.map((r) => parseString(r.document_id)))];
      const blocks = await client.query<Record<string, unknown>>(
        `SELECT document_id, page, x, y, width, height, text FROM document_extraction_blocks
          WHERE document_id = ANY($1::uuid[]) ORDER BY document_id, position`,
        [ids]
      );
      const sizes = await client.query<Record<string, unknown>>(
        `SELECT document_id, page, width_pt, height_pt FROM document_layout_ir_pages
          WHERE document_id = ANY($1::uuid[]) ORDER BY document_id, page`,
        [ids]
      );
      return chosen.flatMap((row) => {
        const documentId = parseString(row.document_id);
        const own = blocks.rows
          .filter((b) => b.document_id === documentId)
          .map((b) => ({
            page: parseNumber(b.page),
            x: parseNumber(b.x),
            y: parseNumber(b.y),
            width: parseNumber(b.width),
            height: parseNumber(b.height),
            text: parseString(b.text),
          }));
        const fieldKey = names.get(parseString(row.name));
        if (!fieldKey || own.length === 0) return [];
        return [
          {
            fieldKey,
            value: parseString(row.value),
            blocks: own,
            position: {
              page: parseNumber(row.page),
              x0: parseNumber(row.x0),
              y0: parseNumber(row.y0),
              x1: parseNumber(row.x1),
              y1: parseNumber(row.y1),
            },
            pages: sizes.rows
              .filter((s) => s.document_id === documentId)
              .map((s) => ({
                page: parseNumber(s.page),
                width: parseNumber(s.width_pt),
                height: parseNumber(s.height_pt),
              })),
          },
        ];
      });
    });
  }

  /** A decided suggestion only comes back when the model proposes a different value. */
  async upsertSuggestions(
    userId: string,
    documentId: string,
    rows: readonly MlSuggestionWrite[]
  ): Promise<void> {
    if (rows.length === 0) return;
    await withTenantPgClient(this.pool, userId, async (client) => {
      for (const s of rows) {
        await client.query(
          `INSERT INTO ml_field_suggestions (document_id, user_id, field_key, value_text,
             confidence, page, x0, y0, x1, y1, revision, implementation_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (document_id, field_key) DO UPDATE SET
             value_text = EXCLUDED.value_text, confidence = EXCLUDED.confidence,
             page = EXCLUDED.page, x0 = EXCLUDED.x0, y0 = EXCLUDED.y0, x1 = EXCLUDED.x1,
             y1 = EXCLUDED.y1, revision = EXCLUDED.revision,
             implementation_id = EXCLUDED.implementation_id, status = 'pending',
             created_at = now(), decided_at = NULL
           WHERE ml_field_suggestions.status = 'pending'
              OR ml_field_suggestions.value_text <> EXCLUDED.value_text`,
          [
            documentId,
            userId,
            s.fieldKey,
            s.value,
            s.confidence,
            s.page,
            ...s.bbox,
            s.revision,
            s.implementationId,
          ]
        );
      }
    });
  }

  async listPendingSuggestions(
    userId: string,
    documentId: string
  ): Promise<MlFieldSuggestionDto[]> {
    return withTenantPgClient(this.pool, userId, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `SELECT id, field_key, value_text, confidence, page, x0, y0, x1, y1, revision,
                implementation_id
           FROM ml_field_suggestions
          WHERE user_id = $1 AND document_id = $2 AND status = 'pending'
          ORDER BY field_key`,
        [userId, documentId]
      );
      return result.rows.map(suggestionRow);
    });
  }

  /** Claims a pending suggestion; null when it is not the caller's or already decided. */
  async decideSuggestion(
    userId: string,
    documentId: string,
    id: string,
    status: 'accepted' | 'rejected'
  ): Promise<MlFieldSuggestionDto | null> {
    return withTenantPgClient(this.pool, userId, async (client) => {
      const result = await client.query<Record<string, unknown>>(
        `UPDATE ml_field_suggestions SET status = $4, decided_at = now()
          WHERE user_id = $1 AND document_id = $2 AND id = $3 AND status = 'pending'
          RETURNING id, field_key, value_text, confidence, page, x0, y0, x1, y1, revision,
                    implementation_id`,
        [userId, documentId, id, status]
      );
      const row = result.rows.at(0);
      return row ? suggestionRow(row) : null;
    });
  }
}
