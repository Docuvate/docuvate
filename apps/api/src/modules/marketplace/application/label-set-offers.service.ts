// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type AcceptLabelSetOfferResultDto,
  BUILTIN_LABEL_SETS,
  type LabelSetOfferDto,
} from '@docuvate/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';

import { NotFoundError } from '../../../shared/domain/errors.js';
import { normalizeLabelKey } from '../../../shared/domain/label-name-similarity.js';
import {
  LABEL_EMBEDDING_REPOSITORY,
  type LabelEmbeddingRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { type LabelSetMatch, LIKELY, offerKey, offersFrom } from '../domain/label-set-offer.js';
import { LabelSetMatcherClient } from '../infrastructure/label-set-matcher.client.js';
import { PgLabelSetPapersRepository } from '../infrastructure/pg-label-set-papers.repository.js';
import { MarketplaceService } from './marketplace.service.js';

/** Documents looked at for an offer. */
const LOOK_AT = 60;

/**
 * Offers label sets of the marketplace that fit the documents of a workspace, and suggests labels of
 * the sets it has. Labels are only ever taken from the catalogue, never made up.
 */
@Injectable()
export class LabelSetOffersService {
  private readonly logger = new Logger(LabelSetOffersService.name);

  constructor(
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    @Inject(LABEL_EMBEDDING_REPOSITORY) private readonly labels: LabelEmbeddingRepository,
    private readonly papers: PgLabelSetPapersRepository,
    private readonly matcher: LabelSetMatcherClient,
    private readonly marketplace: MarketplaceService
  ) {}

  /** The best fitting set the workspace does not have, or nothing. One offer at a time. */
  async list(tenantId: string): Promise<LabelSetOfferDto[]> {
    const [tags, dismissed] = await Promise.all([
      this.taxonomy.listTags(tenantId),
      this.labels.listDismissedRecommendationKeys(tenantId),
    ]);
    const present = new Set(tags.map((t) => t.catalog?.id));
    const sets = BUILTIN_LABEL_SETS.filter((set) => !present.has(set.id));
    let matches: LabelSetMatch[];
    try {
      matches = await this.matcher.match(await this.papers.unlabelled(tenantId, LOOK_AT), sets);
    } catch (error) {
      // An offer is an extra; the screen works without it.
      this.logger.warn(`No label set offers: ${error instanceof Error ? error.message : ''}`);
      return [];
    }
    return offersFrom(matches, new Set(dismissed))
      .slice(0, 1)
      .flatMap((offer) => {
        const set = sets.find((s) => s.id === offer.setId);
        if (!set) return [];
        return [
          {
            setId: set.id,
            name: set.name,
            icon: set.icon,
            description: set.description,
            labels: set.labels.map((label) => label.name),
            documents: offer.matches.map((m) => ({ documentId: m.documentId, label: m.label })),
          },
        ];
      });
  }

  /** Creates the labels of the set and suggests them for the documents they fit. */
  async accept(tenantId: string, setId: string): Promise<AcceptLabelSetOfferResultDto> {
    const set = BUILTIN_LABEL_SETS.find((s) => s.id === setId);
    if (!set) throw new NotFoundError('marketplace.errors.unknownEntry');
    const adopted = await this.marketplace.adoptLabelSet(tenantId, setId);
    let suggested = 0;
    try {
      const papers = await this.papers.unlabelled(tenantId, LOOK_AT);
      suggested = await this.suggest(tenantId, await this.matcher.match(papers, [set]));
    } catch (error) {
      // The set is there; new documents still get suggestions.
      this.logger.warn(`Labels not suggested: ${error instanceof Error ? error.message : ''}`);
    }
    return { ...adopted, suggested };
  }

  async dismiss(tenantId: string, setId: string): Promise<void> {
    if (!BUILTIN_LABEL_SETS.some((s) => s.id === setId)) {
      throw new NotFoundError('marketplace.errors.unknownEntry');
    }
    await this.labels.dismissRecommendation(tenantId, offerKey(setId));
  }

  /** For a new document: the fitting label of each installed set, unless something suggested one. */
  async suggestFor(tenantId: string, documentId: string): Promise<void> {
    const tags = await this.taxonomy.listTags(tenantId);
    const sets = BUILTIN_LABEL_SETS.filter((s) => tags.some((t) => t.catalog?.id === s.id));
    if (sets.length === 0) return;
    if ((await this.taxonomy.listSuggestions(documentId, tenantId)).length > 0) return;
    const papers = await this.papers.unlabelled(tenantId, 1, documentId);
    await this.suggest(tenantId, await this.matcher.match(papers, sets));
  }

  private async suggest(tenantId: string, matches: readonly LabelSetMatch[]): Promise<number> {
    const tags = await this.taxonomy.listTags(tenantId);
    const documents = new Set<string>();
    for (const match of matches) {
      if (match.probability < LIKELY) continue;
      // The workspace may have had a label of this name before; that one is meant then.
      const tag = tags.find((t) => normalizeLabelKey(t.name) === normalizeLabelKey(match.label));
      if (!tag || tag.isInbox) continue;
      await this.taxonomy.upsertSuggestion(match.documentId, tag.id, `catalog:${match.setId}`, {
        source: 'embedding',
        confidence: match.probability,
        decisionTier: 'confirm',
      });
      documents.add(match.documentId);
    }
    return documents.size;
  }
}
