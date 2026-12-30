// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AcceptLabelRecommendationRequest,
  DismissLabelRecommendationRequest,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { normalizeLabelKey } from '../../../shared/domain/label-name-similarity.js';
import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  LABEL_EMBEDDING_REPOSITORY,
  type LabelEmbeddingRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
  USER_PREFERENCES_REPOSITORY,
  type UserPreferencesRepository,
} from '../../../shared/domain/ports.js';
import { assertTagNameNotNearDuplicate } from '../../../shared/domain/tag-name-uniqueness.js';
import { runWithDatabaseSession } from '../../../shared/infrastructure/database/request-database-session.js';
import type { AssignDocumentTag } from '../domain/assign-document-tag.port.js';
import type { CeLabelPropagationSeedPort } from '../domain/ce-label-propagation.port.js';
import { cosineSimilarity } from '../domain/cosine.js';
import { adjustLabelNearThresholdFromFeedback } from '../domain/label-near-threshold.js';
import { parseAssignRecommendationId } from '../domain/label-recommendation-scoring.js';
import { phraseFromRecommendationKey } from '../domain/recommendation-blocklist.js';
import { ApplyCeLabelPropagationUseCase } from './apply-ce-label-propagation.use-case.js';
import { AssignDocumentTagUseCase } from './document-label.use-cases.js';

@Injectable()
export class DismissLabelRecommendationUseCase {
  constructor(
    @Inject(LABEL_EMBEDDING_REPOSITORY) private readonly labelEmbeddings: LabelEmbeddingRepository,
    @Inject(USER_PREFERENCES_REPOSITORY) private readonly prefs: UserPreferencesRepository
  ) {}

  async execute(
    userId: string,
    recommendationId: string,
    options: DismissLabelRecommendationRequest = {}
  ): Promise<void> {
    await this.labelEmbeddings.dismissRecommendation(userId, recommendationId);
    await this.learnFromAssignDismiss(userId, recommendationId);

    if (options.blockFuture !== true) {
      return;
    }
    const fromList = (options.phrases ?? []).map((p) => p.trim()).filter((p) => p.length >= 2);
    const fromKey = phraseFromRecommendationKey(recommendationId) ?? '';
    const single = options.phrase?.trim() ?? (fromKey.length > 0 ? fromKey : '');
    const phrases = [...new Set(single.length >= 2 ? [...fromList, single] : fromList)];
    for (const phrase of phrases) {
      await this.labelEmbeddings.addRecommendationBlocklist(userId, phrase, 'dismiss');
    }
  }

  private async learnFromAssignDismiss(userId: string, recommendationId: string): Promise<void> {
    const parsed = parseAssignRecommendationId(recommendationId);
    if (!parsed) {
      return;
    }
    const similarity = await this.resolveAssignSimilarity(userId, parsed.documentId, parsed.tagId);
    if (similarity == null) {
      return;
    }
    const prefs = await this.prefs.getForUser(userId);
    const next = adjustLabelNearThresholdFromFeedback(
      prefs.labelNearSimilarityThreshold,
      similarity,
      'dismiss'
    );
    await this.prefs.upsert(userId, { labelNearSimilarityThreshold: next });
  }

  private async resolveAssignSimilarity(
    userId: string,
    documentId: string,
    tagId: string
  ): Promise<number | null> {
    const [rows, centroids] = await Promise.all([
      this.labelEmbeddings.listDocumentEmbeddingsForUser(userId),
      this.labelEmbeddings.getTagCentroids(userId),
    ]);
    const row = rows.find((r) => r.documentId === documentId);
    const centroid = centroids.find((c) => c.tagId === tagId)?.centroid;
    if (!row || !centroid || row.embedding.length === 0 || centroid.length === 0) {
      return null;
    }
    return cosineSimilarity(row.embedding, centroid);
  }
}

@Injectable()
export class AcceptLabelRecommendationUseCase {
  constructor(
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    @Inject(LABEL_EMBEDDING_REPOSITORY) private readonly labelEmbeddings: LabelEmbeddingRepository,
    @Inject(USER_PREFERENCES_REPOSITORY) private readonly prefs: UserPreferencesRepository,
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(AssignDocumentTagUseCase) private readonly assignTag: AssignDocumentTag,
    @Inject(ApplyCeLabelPropagationUseCase)
    private readonly ceLabelPropagation: CeLabelPropagationSeedPort
  ) {}

  async execute(userId: string, body: AcceptLabelRecommendationRequest) {
    const id = body.recommendationId.trim();
    if (!id) {
      throw new ValidationError('recommendationId is required');
    }

    if (id.startsWith('assign:')) {
      const parsed = parseAssignRecommendationId(id);
      if (!parsed) {
        throw new ValidationError('Invalid assign recommendation id');
      }
      const tagId = body.tagId ?? parsed.tagId;
      const docIds = (body.documentIds ?? [parsed.documentId]).filter((d) => d.trim().length > 0);
      const excludedIds = (body.excludedDocumentIds ?? []).filter((d) => d.trim().length > 0);
      if (docIds.length === 0) {
        throw new ValidationError('At least one document must be selected');
      }
      await this.assertDocumentsOwnedByUser(userId, [...docIds, ...excludedIds]);
      for (const documentId of docIds) {
        await this.assignTag.execute(documentId, userId, tagId, { learnFromEmbedding: true });
        await this.learnFromAssignAccept(userId, documentId, tagId);
        await this.labelEmbeddings.dismissRecommendation(userId, `assign:${documentId}:${tagId}`);
      }
      if (excludedIds.length > 0) {
        const tag = await this.taxonomy.findTagByIdForUser(tagId, userId);
        const labelKey = tag ? normalizeLabelKey(tag.name) : '';
        if (labelKey) {
          await this.labelEmbeddings.addClusterDocumentExclusions(userId, labelKey, excludedIds);
        }
      }
      await this.labelEmbeddings.dismissRecommendation(userId, id);
      await this.runCeLabelPropagation(userId, tagId);
      return { tagId, action: 'assigned' as const, documentId: docIds[0] };
    }

    if (id.startsWith('new:')) {
      const name = body.proposedName?.trim() ?? (id.startsWith('new:cluster:') ? '' : id.slice(4));
      if (!name || name.length < 2) {
        throw new ValidationError('Label name is required');
      }
      const existingTags = await this.taxonomy.listTags(userId);
      assertTagNameNotNearDuplicate(name, existingTags);
      const tag = await this.taxonomy.createTag(userId, name, {
        color: body.color ?? '#64748b',
        matchingAlgorithm: 'any',
        match: name,
      });
      const docIds = (body.documentIds ?? []).filter((d) => d.trim().length > 0);
      const excludedIds = (body.excludedDocumentIds ?? []).filter((d) => d.trim().length > 0);
      if (id.startsWith('new:cluster:')) {
        if (docIds.length === 0) {
          throw new ValidationError('At least one document must be selected');
        }
        await this.assertDocumentsOwnedByUser(userId, [...docIds, ...excludedIds]);
        for (const documentId of docIds) {
          await this.assignTag.execute(documentId, userId, tag.id, { learnFromEmbedding: true });
        }
        const labelKey = normalizeLabelKey(name);
        if (labelKey && excludedIds.length > 0) {
          await this.labelEmbeddings.addClusterDocumentExclusions(userId, labelKey, excludedIds);
        }
      } else if (docIds.length > 0) {
        await this.assertDocumentsOwnedByUser(userId, docIds);
        for (const documentId of docIds) {
          await this.assignTag.execute(documentId, userId, tag.id, { learnFromEmbedding: true });
        }
      }
      await this.labelEmbeddings.dismissRecommendation(userId, id);
      await this.labelEmbeddings.dismissRecommendation(userId, `new:${normalizeLabelKey(name)}`);
      if (docIds.length > 0) {
        await runWithDatabaseSession(null, () =>
          this.ceLabelPropagation.propagateAfterLabelSeed(userId, tag.id, docIds)
        );
      }
      return { tagId: tag.id, action: 'created' as const };
    }

    if (id.startsWith('merge:')) {
      const parts = id.split(':');
      const keepTagId = body.keepTagId ?? parts[1];
      const removeTagId = body.removeTagId ?? parts[2];
      if (!keepTagId || !removeTagId) {
        throw new ValidationError('keepTagId and removeTagId are required for merge');
      }
      await this.taxonomy.mergeTags(userId, keepTagId, removeTagId);
      await this.labelEmbeddings.dismissRecommendation(userId, id);
      return { tagId: keepTagId, action: 'merged' as const };
    }

    if (id.startsWith('rename:')) {
      const tagId = body.tagId ?? id.split(':')[1];
      const proposedName = body.proposedName?.trim();
      if (!tagId || !proposedName) {
        throw new ValidationError('tagId and proposedName are required for rename');
      }
      const existing = await this.taxonomy.findTagByIdForUser(tagId, userId);
      if (!existing) {
        throw new NotFoundError('Tag');
      }
      const allTags = await this.taxonomy.listTags(userId);
      assertTagNameNotNearDuplicate(proposedName, allTags, tagId);
      const tag = await this.taxonomy.updateTag(tagId, userId, { name: proposedName });
      await this.labelEmbeddings.dismissRecommendation(userId, id);
      return { tagId: tag.id, action: 'renamed' as const };
    }

    throw new ValidationError('Unknown recommendation id');
  }

  private async assertDocumentsOwnedByUser(userId: string, documentIds: string[]): Promise<void> {
    const unique = [...new Set(documentIds)];
    for (const documentId of unique) {
      const doc = await this.documents.findByIdForUser(documentId, userId);
      if (!doc) {
        throw new ValidationError('Document not found');
      }
    }
  }

  private async runCeLabelPropagation(userId: string, tagId: string): Promise<void> {
    const rows = await this.labelEmbeddings.listDocumentEmbeddingsForUser(userId);
    const seedDocumentIds = rows
      .filter((row) => row.nonInboxTagIds.includes(tagId))
      .map((row) => row.documentId);
    if (seedDocumentIds.length === 0) {
      return;
    }
    await runWithDatabaseSession(null, () =>
      this.ceLabelPropagation.propagateAfterLabelSeed(userId, tagId, seedDocumentIds)
    );
  }

  private async learnFromAssignAccept(
    userId: string,
    documentId: string,
    tagId: string
  ): Promise<void> {
    const [rows, centroids, prefs] = await Promise.all([
      this.labelEmbeddings.listDocumentEmbeddingsForUser(userId),
      this.labelEmbeddings.getTagCentroids(userId),
      this.prefs.getForUser(userId),
    ]);
    const row = rows.find((r) => r.documentId === documentId);
    const centroid = centroids.find((c) => c.tagId === tagId)?.centroid;
    if (!row || !centroid || row.embedding.length === 0 || centroid.length === 0) {
      return;
    }
    const similarity = cosineSimilarity(row.embedding, centroid);
    const next = adjustLabelNearThresholdFromFeedback(
      prefs.labelNearSimilarityThreshold,
      similarity,
      'accept'
    );
    await this.prefs.upsert(userId, { labelNearSimilarityThreshold: next });
  }
}
