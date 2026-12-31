// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Readable } from 'node:stream';

import { Inject, Injectable, Logger } from '@nestjs/common';
import type pg from 'pg';
import yazl from 'yazl';

import { OBJECT_STORAGE,type ObjectStorage } from '../../../shared/domain/ports.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { ACCOUNT_QUERIES, WORKSPACE_QUERIES } from '../domain/export-queries.js';

interface StoredDocument {
  id: string;
  filename: string;
  storage_key: string;
}

/** Path of a document inside the archive; no directory parts from the uploaded name. */
function exportPath(id: string, filename: string): string {
  return `dokumente/${id}-${filename.replace(/[\\/\p{Cc}]/gu, '_').slice(-150)}`;
}

/**
 * Right of access and portability (GDPR art. 15 and 20): a ZIP with everything stored about a
 * person as JSON, and the original files when the workspace is their own.
 */
@Injectable()
export class ExportOwnDataUseCase {
  private readonly logger = new Logger(ExportOwnDataUseCase.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage
  ) {}

  /** `workspaceId` is null for members of someone else's: its documents are not theirs. */
  async execute(userId: string, workspaceId: string | null): Promise<Readable> {
    const data: Record<string, unknown[]> = {};
    const read = async (queries: Record<string, string>, id: string) => {
      for (const [name, sql] of Object.entries(queries)) {
        data[name] = (await this.pool.query<{ row: unknown }>(sql, [id])).rows.map((r) => r.row);
      }
    };
    await read(ACCOUNT_QUERIES, userId);
    if (workspaceId !== null) await read(WORKSPACE_QUERIES, workspaceId);
    const zip = new yazl.ZipFile();
    zip.addBuffer(Buffer.from(JSON.stringify(data, null, 2)), 'daten.json');
    if (workspaceId !== null) {
      const documents = await this.pool.query<StoredDocument>(
        `SELECT id, filename, storage_key FROM documents WHERE user_id = $1 ORDER BY created_at`,
        [workspaceId]
      );
      for (const document of documents.rows) this.addFile(zip, document);
    }
    zip.end();
    return new Readable().wrap(zip.outputStream);
  }

  /** Files are read one after the other while the archive is sent. */
  private addFile(zip: yazl.ZipFile, document: StoredDocument): void {
    const path = exportPath(document.id, document.filename);
    zip.addReadStreamLazy(path, (done) => {
      this.storage.getObject(document.storage_key).then(
        (file) => {
          done(null, Readable.from([file]));
        },
        (error: unknown) => {
          this.logger.warn(`export: file of document ${document.id} not readable`, error);
          done(null, Readable.from([Buffer.from('Diese Datei konnte nicht gelesen werden.\n')]));
        }
      );
    });
  }
}
