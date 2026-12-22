// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentExtractionDto } from '@docuvate/contracts';

import type { FolderEntity } from '../../../shared/domain/folder.entity.js';
import type { TagEntity } from '../../taxonomy/domain/taxonomy.entity.js';

export type DocumentStatus = 'uploaded' | 'queued' | 'extracting' | 'ready' | 'failed';

export interface DocumentEntity {
  id: string;
  userId: string;
  filename: string;
  title: string;
  mimeType: string;
  fileSizeBytes: number;
  storageKey: string;
  previewStorageKey?: string | null;
  archivedStorageKey?: string | null;
  contentHash?: string | null;
  status: DocumentStatus;
  extractionFailureReason?: string | null;
  heuristicFieldExtractorVersion?: number;
  documentDate?: Date | null;
  notes?: string | null;
  folderId?: string | null;
  folder?: Pick<FolderEntity, 'id' | 'name'> | null;
  tags: TagEntity[];
  ingestSource?: string | null;
  ownerLine?: string | null;
  /** List join: EXISTS(document_layout_ir). */
  layoutIrAvailable?: boolean;
  /** Set by the paginated list with `includeFields`. */
  pageCount?: number | null;
  createdAt: Date;
  updatedAt: Date;
  extraction?: DocumentExtractionDto;
}
