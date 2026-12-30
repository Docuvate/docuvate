// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import pg from 'pg';

import { PgDocumentRepository } from '../../../modules/documents/infrastructure/pg-document.repository.js';
import { PostgresSearchAdapter } from '../../../modules/documents/infrastructure/postgres-search.adapter.js';
import { PgDuplicateRepository } from '../../../modules/duplicates/infrastructure/pg-duplicate.repository.js';
import { PgDuplicatePairLabelRepository } from '../../../modules/duplicates/infrastructure/pg-duplicate-pair-label.repository.js';
import { PgDuplicateStackRepository } from '../../../modules/duplicates/infrastructure/pg-duplicate-stack.repository.js';
import { HttpExtractionAdapter } from '../../../modules/extraction/infrastructure/http-extraction.adapter.js';
import { WorkerExtractCapacityCoordinator } from '../../../modules/extraction/infrastructure/worker-extract-capacity.coordinator.js';
import { PgFolderRepository } from '../../../modules/folders/infrastructure/pg-folder.repository.js';
import { PgJobOutboxRepository } from '../../../modules/job-outbox/infrastructure/pg-job-outbox.repository.js';
import { HttpLabelFieldExtractionAdapter } from '../../../modules/labels/infrastructure/http-label-field-extraction.adapter.js';
import { PgTagCustomFieldRepository } from '../../../modules/labels/infrastructure/pg-tag-custom-field.repository.js';
import { PgRecognizedFieldRepository } from '../../../modules/recognized-fields/infrastructure/pg-recognized-field.repository.js';
import { PgTaxonomyRepository } from '../../../modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import {
  CLOCK,
  DOCUMENT_REPOSITORY,
  DUPLICATE_PAIR_LABEL_REPOSITORY,
  DUPLICATE_REPOSITORY,
  DUPLICATE_STACK_REPOSITORY,
  EXTRACTION_PORT,
  FOLDER_REPOSITORY,
  ID_GENERATOR,
  JOB_OUTBOX_REPOSITORY,
  LABEL_FIELD_EXTRACTION_PORT,
  OBJECT_STORAGE,
  RECOGNIZED_FIELD_REPOSITORY,
  SEARCH_PORT,
  TAG_CUSTOM_FIELD_REPOSITORY,
  TAXONOMY_REPOSITORY,
} from '../../domain/ports.js';
import { UuidIdGenerator } from '../ids/uuid-id-generator.js';
import { MinioObjectStorage } from '../storage/minio-object.storage.js';
import { SystemClock } from '../time/system-clock.js';
import { SessionPool } from './request-database-session.js';
import { PG_POOL } from './tokens.js';
import {
  buildTypeOrmOptions,
  isOpenApiContractTestMode,
  isOpenApiHeadlessMode,
} from './typeorm-options.js';

const typeOrmRootImports =
  isOpenApiHeadlessMode() || isOpenApiContractTestMode()
    ? []
    : [
        TypeOrmModule.forRoot({
          ...buildTypeOrmOptions(),
          driver: { ...pg, Pool: SessionPool },
          autoLoadEntities: false,
        }),
      ];

@Global()
@Module({
  imports: [...typeOrmRootImports],
  providers: [
    {
      provide: PG_POOL,
      useFactory: () => {
        const url = process.env['DATABASE_URL'];
        if (!url) throw new Error('DATABASE_URL is required');
        return new SessionPool({ connectionString: url });
      },
    },
    { provide: CLOCK, useClass: SystemClock },
    { provide: ID_GENERATOR, useClass: UuidIdGenerator },
    { provide: DOCUMENT_REPOSITORY, useClass: PgDocumentRepository },
    { provide: JOB_OUTBOX_REPOSITORY, useClass: PgJobOutboxRepository },
    { provide: TAXONOMY_REPOSITORY, useClass: PgTaxonomyRepository },
    { provide: OBJECT_STORAGE, useClass: MinioObjectStorage },
    WorkerExtractCapacityCoordinator,
    { provide: EXTRACTION_PORT, useClass: HttpExtractionAdapter },
    { provide: SEARCH_PORT, useClass: PostgresSearchAdapter },
    { provide: FOLDER_REPOSITORY, useClass: PgFolderRepository },
    { provide: DUPLICATE_REPOSITORY, useClass: PgDuplicateRepository },
    { provide: DUPLICATE_PAIR_LABEL_REPOSITORY, useClass: PgDuplicatePairLabelRepository },
    { provide: DUPLICATE_STACK_REPOSITORY, useClass: PgDuplicateStackRepository },
    { provide: TAG_CUSTOM_FIELD_REPOSITORY, useClass: PgTagCustomFieldRepository },
    { provide: LABEL_FIELD_EXTRACTION_PORT, useClass: HttpLabelFieldExtractionAdapter },
    { provide: RECOGNIZED_FIELD_REPOSITORY, useClass: PgRecognizedFieldRepository },
  ],
  exports: [
    PG_POOL,
    CLOCK,
    ID_GENERATOR,
    DOCUMENT_REPOSITORY,
    JOB_OUTBOX_REPOSITORY,
    TAXONOMY_REPOSITORY,
    OBJECT_STORAGE,
    WorkerExtractCapacityCoordinator,
    EXTRACTION_PORT,
    SEARCH_PORT,
    FOLDER_REPOSITORY,
    DUPLICATE_PAIR_LABEL_REPOSITORY,
    DUPLICATE_REPOSITORY,
    DUPLICATE_STACK_REPOSITORY,
    TAG_CUSTOM_FIELD_REPOSITORY,
    LABEL_FIELD_EXTRACTION_PORT,
    RECOGNIZED_FIELD_REPOSITORY,
  ],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class DatabaseModule {}
