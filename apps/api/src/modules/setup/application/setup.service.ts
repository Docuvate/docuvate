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
import { adoptedKinds, propose, worthOffering } from '../domain/proposal.js';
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
    const ids = await this.documents.ownReady(tenantId, documentIds);
    const adopted = adoptedKinds(await this.documents.adoptedSchemas(tenantId));
    return propose(await this.recognizeAll(ids), adopted);
  }

  /**
   * Documents nobody has labelled yet: those that fit a schema the tenant has, which happens when
   * they came in before it, and new kinds.
   */
  async offer(tenantId: string): Promise<SetupProposalDto | null> {
    const documents = await this.documents.newestWithoutLabel(tenantId);
    if (!documents.length) return null;
    const adopted = adoptedKinds(await this.documents.adoptedSchemas(tenantId));
    const inbox = new Set(documents.filter((d) => d.inInbox).map((d) => d.id));
    const recognized = await this.recognizeAll(documents.map((d) => d.id));
    const found = worthOffering(recognized, adopted, inbox);
    return found.size ? propose(found, adopted) : null;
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
