// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CLOCK,
  DOCUMENT_REPOSITORY,
  FOLDER_REPOSITORY,
  ID_GENERATOR,
  OBJECT_STORAGE,
  TAXONOMY_REPOSITORY,
} from '../../../../../shared/domain/ports.js';
import { IntakeExtensionHooks } from '../../../../../shared/infrastructure/extensions/intake-extension-hooks.js';
import { RunDocumentPostOcrPipelineUseCase } from '../../../../document-pipeline/application/run-document-post-ocr-pipeline.use-case.js';
import { QueueExtractionUseCase } from '../../../../documents/application/queue-extraction.use-case.js';
import { ScheduleDuplicateDetectionUseCase } from '../../../../duplicates/application/schedule-duplicate-detection.use-case.js';
import { SyncDocumentSearchIndexUseCase } from '../../../../search/application/sync-document-search-index.use-case.js';
import type { PaperlessDocument } from './paperless-api.types.js';
import { PaperlessImportExecutor } from './paperless-import.executor.js';
import {
  type ConnectorImportRunRow,
  PaperlessImportRepository,
} from './paperless-import.repository.js';

const paperless = vi.hoisted(() => ({ documents: new Array<unknown>(), downloads: 0 }));

vi.mock('./paperless-api.client.js', () => {
  const none = () => Promise.resolve({ items: [], total: 0 });
  return {
    resolvePaperlessCredentials: (credentials: unknown) => Promise.resolve(credentials),
    detectPaperlessApiVersion: () => Promise.resolve(9),
    PaperlessApiClient: class {
      listCustomFields = none;
      listTags = none;
      listCorrespondents = none;
      listDocumentTypes = none;
      listStoragePaths = none;
      listDocuments = () =>
        Promise.resolve({
          count: paperless.documents.length,
          next: null,
          previous: null,
          results: paperless.documents,
        });
      downloadDocument = () => {
        paperless.downloads += 1;
        return Promise.resolve(Buffer.from('file'));
      };
    },
  };
});

const invoice: PaperlessDocument = {
  id: 7,
  title: 'Rechnung',
  content: 'Rechnung 1',
  created: '2026-01-02',
  modified: '2026-01-02T00:00:00Z',
  added: '2026-01-02T00:00:00Z',
  archive_serial_number: null,
  original_file_name: 'rechnung.pdf',
  mime_type: 'application/pdf',
  checksum: 'first',
  correspondent: null,
  document_type: null,
  storage_path: null,
  tags: [],
  custom_fields: [],
};

const run: ConnectorImportRunRow = {
  id: 'run',
  installationId: 'installation',
  userId: 'user',
  status: 'pending',
  paperlessApiVersion: 9,
  ocrMode: 'keep_paperless',
  includeArchivedPdf: true,
  progressProcessed: 0,
  progressTotal: null,
  resumePage: 1,
  resumeModifiedCursor: null,
  incrementalModifiedGt: null,
  retrySourceDocumentIds: null,
  fatalErrorKey: null,
  startedAt: null,
  completedAt: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
};

async function setup() {
  const links = new Map<string, { documentId: string }>();
  const write = () => vi.fn(() => Promise.resolve());
  const documents = {
    create: write(),
    updateForUser: write(),
    setTagsForDocument: write(),
    setContentHash: write(),
    saveExtraction: write(),
    updateStatus: write(),
    findByIdForUser: vi.fn(() => Promise.resolve({ title: 'Rechnung', filename: 'rechnung.pdf' })),
  };
  const storage = { putObject: write(), getObject: vi.fn(), deleteObject: write() };
  const addRunError = write();
  const completeRun = write();
  const imports = {
    markRunRunning: write(),
    updateRunProgress: write(),
    completeRun,
    addRunError,
    ensureRecognizedFieldDefinition: write(),
    setDocumentArchivedStorageKey: write(),
    findSourceLink: (_installation: string, id: string) => Promise.resolve(links.get(id) ?? null),
    upsertSourceLink: vi.fn((link: { sourceDocumentId: string; documentId: string }) => {
      links.set(link.sourceDocumentId, link);
      return Promise.resolve();
    }),
  };
  const useCase = { execute: write() };
  let nextId = 0;
  const module = await Test.createTestingModule({
    providers: [
      {
        provide: PaperlessImportExecutor,
        // Vitest emits no decorator metadata, so the dependencies are named here.
        useFactory: (...deps: ConstructorParameters<typeof PaperlessImportExecutor>) =>
          new PaperlessImportExecutor(...deps),
        inject: [
          PaperlessImportRepository,
          DOCUMENT_REPOSITORY,
          TAXONOMY_REPOSITORY,
          FOLDER_REPOSITORY,
          OBJECT_STORAGE,
          ID_GENERATOR,
          CLOCK,
          QueueExtractionUseCase,
          RunDocumentPostOcrPipelineUseCase,
          SyncDocumentSearchIndexUseCase,
          ScheduleDuplicateDetectionUseCase,
          IntakeExtensionHooks,
        ],
      },
      IntakeExtensionHooks,
      { provide: PaperlessImportRepository, useValue: imports },
      { provide: DOCUMENT_REPOSITORY, useValue: documents },
      {
        provide: TAXONOMY_REPOSITORY,
        useValue: { ensureInboxTag: () => Promise.resolve({ id: 'inbox' }) },
      },
      { provide: FOLDER_REPOSITORY, useValue: {} },
      { provide: OBJECT_STORAGE, useValue: storage },
      { provide: ID_GENERATOR, useValue: { generate: () => `doc-${String((nextId += 1))}` } },
      { provide: CLOCK, useValue: { now: () => new Date(0) } },
      { provide: QueueExtractionUseCase, useValue: useCase },
      { provide: RunDocumentPostOcrPipelineUseCase, useValue: useCase },
      { provide: SyncDocumentSearchIndexUseCase, useValue: useCase },
      { provide: ScheduleDuplicateDetectionUseCase, useValue: useCase },
    ],
  }).compile();
  const executor = module.get(PaperlessImportExecutor);
  const intake = module.get(IntakeExtensionHooks);
  return { executor, documents, storage, addRunError, completeRun, useCase, intake };
}

describe('PaperlessImportExecutor', () => {
  beforeEach(() => {
    paperless.documents = [invoice];
    paperless.downloads = 0;
  });

  it.each([
    ['nothing changed', {}],
    ['its details changed', { title: 'Neu', modified: '2026-02-01T00:00:00Z' }],
    ['its file changed', { checksum: 'second', modified: '2026-02-01T00:00:00Z' }],
  ])('leaves an imported document alone when %s in Paperless', async (_name, change) => {
    const { executor, documents, storage, addRunError, completeRun, useCase } = await setup();
    await executor.runImportJob(run, {});
    expect(documents.create).toHaveBeenCalledTimes(1);
    expect(storage.putObject).toHaveBeenCalledTimes(2); // original and archived PDF
    expect(addRunError).not.toHaveBeenCalled();

    vi.clearAllMocks();
    paperless.downloads = 0;
    paperless.documents = [{ ...invoice, ...change }];
    await executor.runImportJob(run, {});

    expect(paperless.downloads).toBe(0);
    expect(storage.putObject).not.toHaveBeenCalled();
    for (const write of Object.values(documents)) expect(write).not.toHaveBeenCalled();
    expect(useCase.execute).not.toHaveBeenCalled();
    expect(addRunError).not.toHaveBeenCalled();
    expect(completeRun).toHaveBeenCalledWith('run', 'installation', 'completed');
  });

  it('still brings over documents that are new in Paperless', async () => {
    const { executor, documents } = await setup();
    await executor.runImportJob(run, {});
    paperless.documents = [invoice, { ...invoice, id: 8 }];
    await executor.runImportJob(run, {});
    expect(documents.create).toHaveBeenCalledTimes(2);
  });

  it('stops at the first new document while an extension lets connected sources wait', async () => {
    const { executor, documents, intake, addRunError, completeRun } = await setup();
    let paused: string | null = null;
    intake.register({
      paused: () => Promise.resolve(paused),
      reserve: () => {
        paused = 'x.errors.full';
        return Promise.resolve(() => Promise.resolve());
      },
    });
    paperless.documents = [invoice, { ...invoice, id: 8 }, { ...invoice, id: 9 }];
    await expect(executor.runImportJob(run, {})).rejects.toThrow('x.errors.full');
    expect(documents.create).toHaveBeenCalledTimes(1);
    expect(paperless.downloads).toBe(2); // original and archived PDF of the first
    expect(addRunError).not.toHaveBeenCalled();
    expect(completeRun).not.toHaveBeenCalled();
  });
});
