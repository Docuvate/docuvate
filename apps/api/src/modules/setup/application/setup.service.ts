// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SetupLabelRequest, SetupProposalDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import {
  LABEL_EMBEDDING_REPOSITORY,
  type LabelEmbeddingRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { findNearDuplicateTag } from '../../../shared/domain/tag-name-uniqueness.js';
import { recognize } from '../domain/kinds.js';
import { newKinds, propose } from '../domain/proposal.js';
import { PgSetupRepository } from '../infrastructure/pg-setup.repository.js';

@Injectable()
export class SetupService {
  constructor(
    private readonly documents: PgSetupRepository,
    @Inject(LABEL_EMBEDDING_REPOSITORY) private readonly embeddings: LabelEmbeddingRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository
  ) {}

  async proposals(tenantId: string, documentIds: string[]): Promise<SetupProposalDto> {
    // The embedding repository does not check the owner, so only own documents may reach it.
    return propose(await this.recognizeAll(await this.documents.ownReady(tenantId, documentIds)));
  }

  /** Only documents nobody has labelled yet count, and only kinds the archive has no schema for. */
  async offer(tenantId: string): Promise<SetupProposalDto | null> {
    const ids = await this.documents.newestWithoutLabel(tenantId);
    if (!ids.length) return null;
    const known = await this.documents.adoptedSchemas(tenantId);
    const found = newKinds(await this.recognizeAll(ids), known);
    return found.size ? propose(found) : null;
  }

  /** One label per wanted name: an existing one, also in another spelling, or a new one. */
  async labels(
    tenantId: string,
    wanted: SetupLabelRequest[]
  ): Promise<{ id: string; name: string }[]> {
    const tags = await this.taxonomy.listTags(tenantId);
    const result: { id: string; name: string }[] = [];
    for (const { name, color, description } of wanted) {
      let tag = findNearDuplicateTag(name, tags);
      if (!tag) {
        const made = await this.taxonomy.createTag(tenantId, name.trim(), {
          color: color ?? null,
          description: description?.trim() ?? '',
        });
        tags.push(made);
        tag = made;
      }
      result.push({ id: tag.id, name: tag.name });
    }
    return result;
  }

  private async recognizeAll(ids: string[]): Promise<Map<string, string | null>> {
    const found = new Map<string, string | null>();
    for (const id of ids) {
      const vector = await this.embeddings.getDocumentEmbedding(id);
      found.set(id, vector && recognize(vector));
    }
    return found;
  }
}
