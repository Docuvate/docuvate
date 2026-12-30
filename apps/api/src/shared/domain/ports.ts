// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  BlockCorrectionOp,
  ConnectorSide,
  CustomFieldType,
  DocumentListQuery,
  DocumentRegionBlockDto,
  DocumentRegionDto,
  DocumentRegionRole,
  DocumentRegionTableDto,
  DocumentsView,
  DuplicateCandidateSource,
  DuplicateDetectionMode,
  DuplicateFeatureVector,
  EInvoiceDto,
  EInvoiceValidationDto,
  ExtractedField,
  ExtractionBlock,
  ExtractionResult,
  FieldAcceptancePreset,
  FieldCorrectionOp,
  FieldCorrectionScope,
  LabelAutoAssignPreset,
  LabelSuggestionPreset,
  LayoutToken,
  ListView,
  MatchingAlgorithm,
  TableCorrectionOp,
} from '@docuvate/contracts';

import type {
  DocumentEntity,
  DocumentStatus,
} from '../../modules/documents/domain/document.entity.js';
import type {
  JobOutboxRecord,
  JobOutboxRelayClaim,
  JobOutboxStatus,
  ScheduleDocumentExtractionResult,
} from '../../modules/job-outbox/domain/job-outbox.types.js';
import type {
  CorrespondentEntity,
  TagEntity,
  TagSuggestionEntity,
} from '../../modules/taxonomy/domain/taxonomy.entity.js';
import type { FolderEntity } from './folder.entity.js';

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  generate(): string;
}

export interface DocumentUpdatePatch {
  filename?: string;
  mimeType?: string;
  title?: string;
  documentDate?: Date | null;
  notes?: string | null;
  folderId?: string | null;
  tagIds?: string[];
  extractionFields?: ExtractedField[];
  /**
   * The field list comes from recognition, not from a person. Values confirmed in the meantime
   * then stay as they are, even when the list was read before that.
   */
  automatic?: boolean;
  extractionBlocks?: ExtractionBlock[];
}

export interface DocumentRepository {
  create(doc: DocumentEntity): Promise<DocumentEntity>;
  findById(id: string): Promise<DocumentEntity | null>;
  findByIdForUser(id: string, userId: string): Promise<DocumentEntity | null>;
  filterOwnedDocumentIds(userId: string, documentIds: string[]): Promise<string[]>;
  listFieldValuesForDocuments(
    userId: string,
    documentIds: readonly string[]
  ): Promise<
    {
      documentId: string;
      title: string;
      filename: string;
      fieldKey: string;
      value: string;
      confidence: number | null;
    }[]
  >;
  listForUser(userId: string, filters?: DocumentListQuery): Promise<DocumentEntity[]>;
  listPageForUser(
    userId: string,
    filters: DocumentListQuery
  ): Promise<{ entities: DocumentEntity[]; hasMore: boolean; nextCursor: string | null }>;
  countForUser(userId: string, filters?: DocumentListQuery): Promise<number>;
  updateStatus(
    id: string,
    status: DocumentStatus,
    options?: { failureReason?: string | null }
  ): Promise<void>;
  tryClaimForExtraction(
    id: string,
    staleAfterSeconds: number
  ): Promise<'claimed' | 'already_ready' | 'busy'>;
  setHeuristicFieldExtractorVersion(documentId: string, version: number): Promise<void>;
  listDocumentIdsNeedingHeuristicFieldRefresh(
    userId: string,
    currentVersion: number,
    limit: number
  ): Promise<string[]>;
  saveExtraction(id: string, result: ExtractionResult): Promise<void>;
  saveExtractionImages(
    documentId: string,
    images: {
      id: string;
      page: number;
      x: number;
      y: number;
      width: number;
      height: number;
      kind: 'embedded' | 'figure';
      caption: string | null;
      thumbnailStorageKey: string;
    }[]
  ): Promise<void>;
  findEInvoiceForUser(id: string, userId: string): Promise<EInvoiceDto | null>;
  saveEInvoiceValidation(
    id: string,
    userId: string,
    validation: EInvoiceValidationDto
  ): Promise<void>;
  findLayoutIrForUser(id: string, userId: string): Promise<Record<string, unknown> | null>;
  updateForUser(id: string, userId: string, patch: DocumentUpdatePatch): Promise<DocumentEntity>;
  deleteForUser(id: string, userId: string): Promise<DocumentEntity>;
  setTagsForDocument(documentId: string, tagIds: string[]): Promise<void>;
  addTagToDocuments(userId: string, documentIds: string[], tagId: string): Promise<number>;
  removeTagFromDocuments(userId: string, documentIds: string[], tagId: string): Promise<number>;
  setAbsenderFieldForDocuments(
    userId: string,
    documentIds: string[],
    value: string | null
  ): Promise<number>;
  deleteDocuments(userId: string, documentIds: string[]): Promise<DocumentEntity[]>;
  setContentHash(id: string, hash: string): Promise<void>;
  setExtractedTextHash(id: string, hash: string): Promise<void>;
  setPreviewStorageKey(id: string, previewStorageKey: string | null): Promise<void>;
  setFolderForDocuments(
    userId: string,
    documentIds: string[],
    folderId: string | null
  ): Promise<number>;
  moveDocumentsToFolder(
    userId: string,
    documentIds: string[],
    folderId: string | null
  ): Promise<{
    affected: number;
    previousFolderIds: { documentId: string; folderId: string | null }[];
  }>;
}

export interface TagWriteOptions {
  color?: string | null;
  /** What documents with this label look like (meaning for the classifier). */
  description?: string;
  /** Marketplace label set the label comes from (create only). */
  catalog?: { id: string; version: number } | null;
  isInbox?: boolean;
  matchingAlgorithm?: MatchingAlgorithm;
  match?: string;
}

export interface TagSearchParams {
  q?: string;
  limit: number;
  cursor?: string;
  excludeInbox?: boolean;
}

export interface TagSearchPage {
  entities: TagEntity[];
  hasMore: boolean;
  nextCursor: string | null;
  total: number | null;
}

export interface TaxonomyRepository {
  listTags(userId: string): Promise<TagEntity[]>;
  searchTags(userId: string, params: TagSearchParams): Promise<TagSearchPage>;
  findTagByIdForUser(id: string, userId: string): Promise<TagEntity | null>;
  createTag(userId: string, name: string, options?: TagWriteOptions): Promise<TagEntity>;
  updateTag(
    id: string,
    userId: string,
    patch: TagWriteOptions & { name?: string }
  ): Promise<TagEntity>;
  deleteTag(id: string, userId: string): Promise<void>;
  mergeTags(userId: string, keepTagId: string, removeTagId: string): Promise<void>;
  ensureInboxTag(userId: string): Promise<TagEntity>;

  listCorrespondents(userId: string): Promise<CorrespondentEntity[]>;
  findCorrespondentByIdForUser(id: string, userId: string): Promise<CorrespondentEntity | null>;
  createCorrespondent(
    userId: string,
    name: string,
    matchingAlgorithm?: MatchingAlgorithm,
    match?: string
  ): Promise<CorrespondentEntity>;
  updateCorrespondent(
    id: string,
    userId: string,
    patch: { name?: string; matchingAlgorithm?: MatchingAlgorithm; match?: string }
  ): Promise<CorrespondentEntity>;
  deleteCorrespondent(id: string, userId: string): Promise<void>;

  listTagsForDocument(documentId: string): Promise<TagEntity[]>;
  assignTagToDocument(
    documentId: string,
    tagId: string,
    options?: { userConfirmed?: boolean }
  ): Promise<void>;
  removeTagFromDocument(documentId: string, tagId: string): Promise<void>;
  clearInboxTagForDocument(documentId: string, userId: string): Promise<void>;

  listSuggestions(documentId: string, userId: string): Promise<TagSuggestionEntity[]>;
  listSuggestionsForDocuments(
    documentIds: string[],
    userId: string
  ): Promise<Map<string, TagSuggestionEntity[]>>;
  listTagsForDocuments(documentIds: string[]): Promise<Map<string, TagEntity[]>>;
  upsertSuggestion(
    documentId: string,
    tagId: string,
    reason: string,
    options?: {
      source?: 'rule' | 'embedding' | 'embedding_density';
      confidence?: number;
      decisionTier?: 'auto_apply' | 'confirm' | 'none';
    }
  ): Promise<void>;
  dismissSuggestion(documentId: string, tagId: string): Promise<void>;
  clearSuggestion(documentId: string, tagId: string): Promise<void>;
}

/** S3-compatible object storage (MinIO today; SeaweedFS or other backends via adapter). */
/** Applies the official rules to a stored file. */
export interface EInvoiceValidationPort {
  /** Null when the file holds no e-invoice. */
  validate(content: Buffer, mimeType: string): Promise<EInvoiceValidationDto | null>;
}

export interface ObjectStorage {
  putObject(key: string, data: Buffer, mimeType: string): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

export interface ExtractionExtractOptions {
  engine?: string;
  embeddingDensityState?: Record<string, unknown>;
  buildExactFactIndex?: boolean;
}

export interface ExtractionCompareItem {
  engine: string;
  elapsedMs: number;
  error?: string | null;
  text?: string | null;
  charCount?: number | null;
  blockCount?: number | null;
  fields?: ExtractedField[];
}

export interface ExtractionWorkerPayload {
  result: ExtractionResult;
  previewPdf: Buffer | null;
}

export interface ExtractionPort {
  extract(
    buffer: Buffer,
    mimeType: string,
    options?: ExtractionExtractOptions
  ): Promise<ExtractionWorkerPayload>;
  listEngines(): Promise<
    {
      id: string;
      label: string;
      description: string;
      available?: boolean;
      arenaEligible?: boolean;
    }[]
  >;
  compare(
    buffer: Buffer,
    mimeType: string,
    engines: string[],
    maxPages?: number | null
  ): Promise<{ items: ExtractionCompareItem[]; engines: string[] }>;
}

/** What one person chose on the pages with labels, schemas and connectors; null until they do. */
export interface ListPreferences {
  labelsView: ListView | null;
  schemasView: ListView | null;
  connectorsView: ListView | null;
  /** Shown sides; empty shows all. */
  connectorSides: ConnectorSide[] | null;
}

export interface UserPreferencesEntity extends ListPreferences {
  userId: string;
  preferredExtractorEngine: string;
  useArenaWinnerAsDefault: boolean;
  arenaWinnerEngine: string | null;
  /** Learned cosine threshold for Labelraum “near unlabeled” and assign recommendations. */
  labelNearSimilarityThreshold: number;
  /** When true, gated catalog fields need label confidence or assignment (workspace field acceptance). */
  fieldExtractionConfidenceGateEnabled: boolean;
  /** All must be assigned on the document before gated extraction (AND). */
  fieldExtractionRequiredLabelIds: string[];
  advancedFeaturesEnabled: boolean;
  themePreference: 'light' | 'dark' | 'system';
  locale: 'de' | 'en' | null;
  /** The view on the documents this person chose last; null until they choose one. */
  documentsView: DocumentsView | null;
  /** Whether this person has finished or skipped the guided set-up. */
  setupSeen: boolean;
  updatedAt: Date;
}

export interface UserPreferencesRepository {
  getForUser(userId: string): Promise<UserPreferencesEntity>;
  upsert(
    userId: string,
    patch: {
      preferredExtractorEngine?: string;
      useArenaWinnerAsDefault?: boolean;
      arenaWinnerEngine?: string | null;
      labelNearSimilarityThreshold?: number;
      fieldExtractionConfidenceGateEnabled?: boolean;
      fieldExtractionRequiredLabelIds?: string[];
      advancedFeaturesEnabled?: boolean;
      themePreference?: 'light' | 'dark' | 'system';
      locale?: 'de' | 'en' | null;
    }
  ): Promise<UserPreferencesEntity>;
  setDocumentsView(userId: string, view: DocumentsView): Promise<void>;
  /** Only the given ones change. */
  setListPreferences(userId: string, patch: Partial<ListPreferences>): Promise<void>;
  setThemePreference(userId: string, theme: 'light' | 'dark' | 'system'): Promise<void>;
  setSetupSeen(userId: string, seen: boolean): Promise<void>;
  recordArenaRating(input: {
    userId: string;
    documentId: string | null;
    winnerEngine: string;
    comparedEngines: string[];
    rating?: number | null;
    source?: 'manual' | 'sample';
    compareSnapshot?: Record<string, unknown> | null;
  }): Promise<void>;
}

export const USER_PREFERENCES_REPOSITORY = Symbol('USER_PREFERENCES_REPOSITORY');

export interface WorkspaceMlSettings {
  labelAutoAssign: LabelAutoAssignPreset;
  labelSuggestions: LabelSuggestionPreset;
  duplicateDetection: DuplicateDetectionMode;
  fieldAcceptance: FieldAcceptancePreset;
}

export interface WorkspaceMlSettingsRepository {
  get(): Promise<WorkspaceMlSettings>;
  update(
    patch: Partial<WorkspaceMlSettings>,
    updatedByUserId: string
  ): Promise<WorkspaceMlSettings>;
}

export const WORKSPACE_ML_SETTINGS_REPOSITORY = Symbol('WORKSPACE_ML_SETTINGS_REPOSITORY');

export interface ExtractionFieldCorrectionRecord {
  id: string;
  userId: string;
  documentId: string;
  fieldKey: string;
  oldValue: string;
  newValue: string;
  labelTagIds: string[];
  fieldTagId: string | null;
  source: 'user_correction';
  createdAt: Date;
}

/** Where a user-confirmed or user-corrected value sits; page-normalized bbox, document text offsets. */
export interface FieldFeedbackPosition {
  source: 'model_fact' | 'user_region';
  page: number;
  docCharStart: number | null;
  docCharEnd: number | null;
  bbox: { x0: number; y0: number; x1: number; y1: number } | null;
  blockIndexes: number[];
}

export interface FieldCorrectionWrite {
  documentId: string;
  fieldKey: string;
  oldValue: string;
  newValue: string;
  labelTagIds: string[];
  fieldTagId: string | null;
  position: FieldFeedbackPosition | null;
}

export interface FieldConfirmationWrite {
  documentId: string;
  fieldKey: string;
  value: string;
  labelTagIds: string[];
  fieldTagId: string | null;
  position: FieldFeedbackPosition | null;
}

export interface FieldTrainingExample {
  feedbackId: string;
  kind: 'confirmation' | 'correction';
  documentId: string;
  fieldName: string;
  value: string;
  recordedAt: Date;
  position: FieldFeedbackPosition | null;
}

export interface ExtractionFieldFeedbackRepository {
  insertCorrectionsIdempotent(userId: string, rows: FieldCorrectionWrite[]): Promise<number>;
  /** Inserts or updates the confirmed value; returns rows written. */
  upsertConfirmations(userId: string, rows: FieldConfirmationWrite[]): Promise<number>;
  listTrainingExamples(
    userId: string,
    options: { limit: number; after: { recordedAt: Date; feedbackId: string } | null }
  ): Promise<FieldTrainingExample[]>;
  listForUser(
    userId: string,
    options?: { limit?: number; afterCreatedAt?: Date; afterId?: string }
  ): Promise<ExtractionFieldCorrectionRecord[]>;
  listRecentForFieldKeys(
    userId: string,
    fieldKeys: readonly string[],
    options?: { limitPerField?: number; excludeDocumentId?: string }
  ): Promise<LabelFieldExtractionExample[]>;
  listCorrectedFieldKeysForDocument(userId: string, documentId: string): Promise<string[]>;
}

export const EXTRACTION_FIELD_FEEDBACK_REPOSITORY = Symbol('EXTRACTION_FIELD_FEEDBACK_REPOSITORY');

/** An active user-drawn field region on a document. */
export interface FieldRegionAnchor {
  fieldKey: string;
  page: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  blockIndexes: number[];
}

/** A model-extracted fact with its stored provenance. */
export interface ExtractedFactAnchor {
  predicateKey: string;
  value: string;
  page: number | null;
  docCharStart: number | null;
  docCharEnd: number | null;
  bbox: { x: number; y: number; width: number; height: number } | null;
}

export interface FieldFeedbackAnchorReader {
  listAnchors(
    userId: string,
    documentId: string
  ): Promise<{ regions: FieldRegionAnchor[]; facts: ExtractedFactAnchor[] }>;
}

export const FIELD_FEEDBACK_ANCHOR_READER = Symbol('FIELD_FEEDBACK_ANCHOR_READER');

export interface TagCustomFieldRecord {
  id: string;
  tagId: string;
  userId: string;
  key: string;
  label: string;
  fieldType: CustomFieldType;
  sortOrder: number;
}

export interface TagCustomFieldRepository {
  listForTag(tagId: string, userId: string): Promise<TagCustomFieldRecord[]>;
  listForUser(userId: string): Promise<TagCustomFieldRecord[]>;
  replaceForTag(
    tagId: string,
    userId: string,
    fields: {
      key: string;
      label: string;
      fieldType: CustomFieldType;
      sortOrder: number;
    }[]
  ): Promise<TagCustomFieldRecord[]>;
}

export const TAG_CUSTOM_FIELD_REPOSITORY = Symbol('TAG_CUSTOM_FIELD_REPOSITORY');

export interface RecognizedFieldRecord {
  id: string;
  userId: string;
  key: string;
  label: string;
  fieldType: CustomFieldType;
  sortOrder: number;
  extractForAllDocuments: boolean;
  gateLabelIds: string[];
  gateLabelMatch: 'any' | 'all';
  minLabelConfidence: number | null;
  confidenceGateEnabled: boolean | null;
  showInFilter: boolean;
}

export interface RecognizedFieldRepository {
  listForUser(userId: string): Promise<RecognizedFieldRecord[]>;
  replaceForUser(
    userId: string,
    fields: {
      key: string;
      label: string;
      fieldType: CustomFieldType;
      sortOrder: number;
      extractForAllDocuments: boolean;
      gateLabelIds: string[];
      gateLabelMatch: 'any' | 'all';
      minLabelConfidence: number | null;
      confidenceGateEnabled: boolean | null;
    }[]
  ): Promise<RecognizedFieldRecord[]>;
}

export const RECOGNIZED_FIELD_REPOSITORY = Symbol('RECOGNIZED_FIELD_REPOSITORY');

export interface LabelFieldDefinitionInput {
  key: string;
  label: string;
  fieldType: CustomFieldType;
}

export interface LabelFieldExtractionExample {
  fieldKey: string;
  value: string;
  labelTagIds: string[];
  /** Field label from the catalog — teaches anchor text, not only corrected values. */
  label?: string;
  fieldType?: CustomFieldType;
}

/** What a schema says about a field beyond its name (Schema Studio). */
export interface SchemaFieldMeaning {
  description: string;
  positiveExamples: string[];
  negativeExamples: string[];
}

/** A value a person confirmed in another document, with that document's layout blocks. */
export interface ConfirmedFieldValue {
  fieldKey: string;
  value: string;
  blocks: ExtractionBlock[];
  /** Where the person confirmed the value; only rankers that need exact evidence use it. */
  position?: { page: number; x0: number; y0: number; x1: number; y1: number };
  pages?: WorkerPageSize[];
}

export interface WorkerPageSize {
  page: number;
  width: number;
  height: number;
}

/** The ranker binding pinned for a job, sent to the worker as is. */
export interface SchemaRankerPlan {
  implementationId: string;
  artifactId: string | null;
  artifactDigest: string | null;
  encoderSpaceId: string | null;
}

/** The worker cannot run the pinned plan. It never substitutes another model. */
export class MlPlanUnavailableError extends Error {}

export interface SchemaFieldExtractionResult extends ExtractedField {
  /** Calibrated probability is below the model's acceptance threshold. */
  abstained: boolean;
  /** Reported by rankers that distinguish a suggestion from no answer. */
  decision?: 'accept' | 'review' | 'none';
  /** One-based page and page-relative box of the source unit. */
  page?: number;
  bbox?: [number, number, number, number];
}

export interface LabelFieldExtractionPort {
  extractLabelFields(
    text: string,
    tagName: string,
    fields: LabelFieldDefinitionInput[],
    options?: { examples?: LabelFieldExtractionExample[] }
  ): Promise<ExtractedField[]>;
  /**
   * Learned, layout-aware extraction from stored blocks. Resolves to null when the worker does
   * not offer it, so callers can fall back to ``extractLabelFields``.
   */
  extractSchemaFields(
    blocks: ExtractionBlock[],
    fields: (LabelFieldDefinitionInput & Partial<SchemaFieldMeaning>)[],
    confirmed: ConfirmedFieldValue[],
    options?: { plan: SchemaRankerPlan; pages: WorkerPageSize[] }
  ): Promise<SchemaFieldExtractionResult[] | null>;
}

export const LABEL_FIELD_EXTRACTION_PORT = Symbol('LABEL_FIELD_EXTRACTION_PORT');

export interface EmbeddingPort {
  embedTexts(
    texts: string[],
    options?: { inputType?: 'query' | 'passage'; signal?: AbortSignal }
  ): Promise<{ model: string; embeddings: number[][] }>;
}

export interface DocumentEmbeddingReference {
  documentId: string;
  tagIds: string[];
  embedding: number[];
}

export interface TagCentroidRecord {
  tagId: string;
  sampleCount: number;
  centroid: number[];
}

export interface UserDocumentEmbeddingRow {
  documentId: string;
  title: string;
  filename: string;
  embedding: number[];
  nonInboxTagIds: string[];
}

export interface LabelRecommendationBlocklistEntry {
  id: string;
  phrase: string;
  source: 'manual' | 'dismiss';
  createdAt: Date;
}

export interface LabelRecommendationBlocklistPattern {
  id: string;
  pattern: string;
  createdAt: Date;
}

export interface LabelClusterDocumentExclusion {
  labelKey: string;
  documentId: string;
}

export interface LabelEmbeddingRepository {
  saveDocumentEmbedding(
    documentId: string,
    userId: string,
    model: string,
    embedding: number[]
  ): Promise<void>;
  getDocumentEmbedding(documentId: string): Promise<number[] | null>;
  countExtractedDocumentsForMap(userId: string): Promise<number>;
  listDocumentIdsMissingEmbeddings(userId: string, limit: number): Promise<string[]>;
  listDocumentEmbeddingsForUser(userId: string): Promise<UserDocumentEmbeddingRow[]>;
  /** Labels assigned or accepted by the user (excludes rule/ML auto-assign). */
  listUserConfirmedDocumentEmbeddingsForUser(userId: string): Promise<UserDocumentEmbeddingRow[]>;
  listLabeledDocumentEmbeddings(
    userId: string,
    excludeDocumentId: string
  ): Promise<DocumentEmbeddingReference[]>;
  getTagCentroids(userId: string): Promise<TagCentroidRecord[]>;
  listDismissedRecommendationKeys(userId: string): Promise<string[]>;
  dismissRecommendation(userId: string, recommendationKey: string): Promise<void>;
  listClusterDocumentExclusions(userId: string): Promise<LabelClusterDocumentExclusion[]>;
  addClusterDocumentExclusions(
    userId: string,
    labelKey: string,
    documentIds: string[]
  ): Promise<void>;
  listRecommendationBlocklist(userId: string): Promise<LabelRecommendationBlocklistEntry[]>;
  addRecommendationBlocklist(
    userId: string,
    phrase: string,
    source: 'manual' | 'dismiss'
  ): Promise<LabelRecommendationBlocklistEntry>;
  removeRecommendationBlocklist(userId: string, entryId: string): Promise<void>;
  listRecommendationBlocklistPatterns(
    userId: string
  ): Promise<LabelRecommendationBlocklistPattern[]>;
  addRecommendationBlocklistPattern(
    userId: string,
    pattern: string
  ): Promise<LabelRecommendationBlocklistPattern>;
  removeRecommendationBlocklistPattern(userId: string, patternId: string): Promise<void>;
  saveTagCentroid(
    tagId: string,
    userId: string,
    model: string,
    sampleCount: number,
    centroid: number[]
  ): Promise<void>;
  recordFeedback(
    userId: string,
    documentId: string,
    tagId: string,
    action: 'accept' | 'reject'
  ): Promise<void>;
  countRejectionsForTag(userId: string, tagId: string): Promise<number>;
}

export interface SearchPort {
  search(
    userId: string,
    query: string,
    filters?: Omit<DocumentListQuery, 'q'>
  ): Promise<DocumentEntity[]>;
}

export interface FolderListItem extends FolderEntity {
  documentCount: number;
}

export interface FolderRepository {
  listForUser(userId: string): Promise<FolderListItem[]>;
  findByIdForUser(id: string, userId: string): Promise<FolderEntity | null>;
  create(id: string, userId: string, name: string, parentId: string | null): Promise<FolderEntity>;
  update(
    id: string,
    userId: string,
    patch: { name?: string; parentId?: string | null }
  ): Promise<FolderEntity>;
  delete(id: string, userId: string): Promise<void>;
}

export interface DuplicateCandidateEntity {
  id: string;
  userId: string;
  documentId: string;
  candidateDocumentId: string;
  candidateTitle: string;
  candidateFilename: string;
  similarity: number;
  source: DuplicateCandidateSource;
  dismissed: boolean;
}

export interface DuplicatePairLabelRepository {
  getLogitInterceptDelta(userId: string): Promise<number>;
  upsertLabel(
    userId: string,
    documentIdA: string,
    documentIdB: string,
    label: 'duplicate' | 'not_duplicate',
    features: DuplicateFeatureVector
  ): Promise<void>;
  refitUserCalibration(userId: string): Promise<void>;
}

export interface DuplicateRepository {
  upsertCandidate(
    userId: string,
    documentId: string,
    candidateDocumentId: string,
    similarity: number,
    source: DuplicateCandidateSource
  ): Promise<void>;
  listForDocument(documentId: string, userId: string): Promise<DuplicateCandidateEntity[]>;
  dismiss(documentId: string, candidateDocumentId: string, userId: string): Promise<void>;
  undismiss(documentId: string, candidateDocumentId: string, userId: string): Promise<void>;
  isPairDismissed(
    userId: string,
    documentId: string,
    candidateDocumentId: string
  ): Promise<boolean>;
  countPendingByDocumentIds(userId: string, documentIds: string[]): Promise<Map<string, number>>;
  findDocumentIdsByHash(userId: string, hash: string, excludeDocumentId: string): Promise<string[]>;
  findDocumentIdsByExtractedTextHash(
    userId: string,
    hash: string,
    excludeDocumentId: string
  ): Promise<string[]>;
  getDocumentMeanInt8(
    userId: string,
    documentId: string
  ): Promise<{ scale: number; int8: Buffer } | null>;
  listCompactDocumentEmbeddings(
    userId: string,
    excludeDocumentId: string
  ): Promise<{ documentId: string; scale: number; int8: Buffer }[]>;
  loadEmbeddingPeersByIds(
    userId: string,
    documentIds: string[]
  ): Promise<
    {
      documentId: string;
      embedding: number[];
      filename: string;
      title: string;
      documentDate: Date | null;
      extractedText: string | null;
      extractedFields: unknown;
    }[]
  >;
  listDocumentEmbeddings(
    userId: string,
    excludeDocumentId: string
  ): Promise<
    {
      documentId: string;
      embedding: number[];
      filename: string;
      title: string;
      documentDate: Date | null;
      extractedText: string | null;
      extractedFields: unknown;
    }[]
  >;
  listPendingPairs(userId: string): Promise<{ documentId: string; candidateDocumentId: string }[]>;
  listActiveCandidates(userId: string): Promise<DuplicateCandidateEntity[]>;
  listDocumentIdsBySharedHash(userId: string): Promise<string[][]>;
  listSmartDuplicatePeers(
    userId: string,
    excludeDocumentId: string,
    correspondentId: string | null,
    documentDate: Date | null
  ): Promise<
    {
      documentId: string;
      filename: string;
      title: string;
      extractedText: string | null;
    }[]
  >;
}

export interface DuplicateStackSummary {
  stackId: string;
  versionCount: number;
  pendingReview: boolean;
}

export interface DuplicateStackMemberRow {
  stackId: string;
  documentId: string;
  role: 'primary' | 'version';
  title: string;
  filename: string;
  status: DocumentStatus;
  mimeType: string;
  joinedAt: Date;
}

export interface DuplicateStackRepository {
  syncFromPendingCandidates(userId: string): Promise<void>;
  linkPair(userId: string, documentIdA: string, documentIdB: string): Promise<void>;
  getMembership(
    documentId: string,
    userId: string
  ): Promise<{ stackId: string; role: 'primary' | 'version' } | null>;
  listMembers(stackId: string, userId: string): Promise<DuplicateStackMemberRow[]>;
  summariesForPrimaryDocuments(
    userId: string,
    documentIds: string[]
  ): Promise<Map<string, DuplicateStackSummary>>;
  setPrimary(userId: string, stackId: string, documentId: string): Promise<void>;
  removeMember(userId: string, documentId: string): Promise<void>;
  handleDocumentDeleted(userId: string, documentId: string): Promise<void>;
}

export interface DocumentLayoutIrSnapshot {
  ir: Record<string, unknown>;
  irSha256: string;
}

export interface DocumentRegionRecord extends DocumentRegionDto {
  supersededBy: string | null;
}

export interface FieldSuggestionRejectRecord {
  id: string;
  correctionId: string;
  fieldKey: string;
  value: string;
  valueNormalized: string;
  createdAt: string;
}

export interface InsertFieldCorrectionInput {
  id: string;
  userId: string;
  documentId: string;
  op: FieldCorrectionOp;
  fieldKey: string;
  beforeRegionId: string | null;
  afterRegionId: string | null;
  oldValue: string | null;
  newValue: string | null;
  scope: FieldCorrectionScope;
  tagId: string | null;
}

export interface InsertTableCorrectionInput {
  id: string;
  userId: string;
  documentId: string;
  op: TableCorrectionOp;
  beforeRegionId: string | null;
  afterRegionId: string | null;
  oldValue: string | null;
  newValue: string | null;
}

export interface InsertDocumentRegionInput {
  id: string;
  documentId: string;
  page: number;
  shape: 'rect' | 'polygon';
  role: DocumentRegionRole;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  irSha256: string;
  blockIndexes: readonly number[];
  boundText?: string;
  fieldKey?: string;
  valueOverride?: string | null;
  table?: DocumentRegionTableDto;
  block?: DocumentRegionBlockDto;
}

export interface InsertBlockCorrectionInput {
  id: string;
  userId: string;
  documentId: string;
  op: BlockCorrectionOp;
  beforeRegionId: string | null;
  afterRegionId: string | null;
  oldValue: string | null;
  newValue: string | null;
}

export interface DocumentRegionRepository {
  findLayoutIrSnapshot(
    documentId: string,
    userId: string
  ): Promise<DocumentLayoutIrSnapshot | null>;
  listActiveRegions(documentId: string, role?: DocumentRegionRole): Promise<DocumentRegionRecord[]>;
  findRegionById(documentId: string, regionId: string): Promise<DocumentRegionRecord | null>;
  findActiveFieldRegion(documentId: string, fieldKey: string): Promise<DocumentRegionRecord | null>;
  insertRegion(input: InsertDocumentRegionInput): Promise<DocumentRegionRecord>;
  supersedeRegion(regionId: string, successorId: string | null): Promise<void>;
  insertFieldCorrection(input: InsertFieldCorrectionInput): Promise<boolean>;
  insertTableCorrection(input: InsertTableCorrectionInput): Promise<boolean>;
  insertBlockCorrection(input: InsertBlockCorrectionInput): Promise<boolean>;
  findFieldCorrection(
    documentId: string,
    correctionId: string
  ): Promise<InsertFieldCorrectionInput | null>;
  findTableCorrection(
    documentId: string,
    correctionId: string
  ): Promise<InsertTableCorrectionInput | null>;
  withdrawFieldCorrection(documentId: string, correctionId: string): Promise<boolean>;
  listActiveFieldSuggestionRejects(documentId: string): Promise<FieldSuggestionRejectRecord[]>;
  listActiveFieldSuggestionRejectsForDocuments(
    documentIds: readonly string[]
  ): Promise<Map<string, FieldSuggestionRejectRecord[]>>;
  insertFieldSuggestionReject(input: {
    id: string;
    documentId: string;
    userId: string;
    fieldKey: string;
    valueRaw: string;
    valueNormalized: string;
    correctionId: string;
  }): Promise<boolean>;
  withdrawFieldSuggestionRejectByCorrection(
    documentId: string,
    correctionId: string
  ): Promise<boolean>;
  findActiveFieldSuggestionReject(
    documentId: string,
    fieldKey: string,
    valueNormalized: string
  ): Promise<FieldSuggestionRejectRecord | null>;
  withdrawTableCorrection(documentId: string, correctionId: string): Promise<boolean>;
  replaceFieldTokenSpans(
    documentId: string,
    fieldKey: string,
    blockIndexes: readonly number[]
  ): Promise<void>;
  remapActiveRegions(
    documentId: string,
    tokens: readonly LayoutToken[],
    irSha256: string
  ): Promise<void>;
}

export const DOCUMENT_REGION_REPOSITORY = Symbol('DOCUMENT_REGION_REPOSITORY');

export interface DocumentPageTransformRepository {
  listForDocument(
    documentId: string
  ): Promise<import('@docuvate/contracts').DocumentPageTransformDto[]>;
  replacePipelineTransforms(
    documentId: string,
    transforms: { page: number; rotationQuarterTurns: 0 | 1 | 2 | 3 }[]
  ): Promise<void>;
  upsertUserTransform(input: {
    documentId: string;
    page: number;
    rotationQuarterTurns: 0 | 1 | 2 | 3;
    deskewDeg: number;
    userId: string;
    correctionId: string;
  }): Promise<import('@docuvate/contracts').DocumentPageTransformDto>;
}

export const DOCUMENT_PAGE_TRANSFORM_REPOSITORY = Symbol('DOCUMENT_PAGE_TRANSFORM_REPOSITORY');

export interface JobOutboxRepository {
  /** Inserts or reactivates an outbox row and sets the document status to queued in one transaction. */
  scheduleDocumentExtraction(
    documentId: string,
    userId: string,
    options?: { maxAttempts?: number }
  ): Promise<ScheduleDocumentExtractionResult>;
  /** Claims due/stuck rows for relay (SKIP LOCKED). Rows already at max attempts are failed instead. */
  claimForRelay(limit: number, claim: JobOutboxRelayClaim): Promise<JobOutboxRecord[]>;
  markEnqueued(outboxId: string): Promise<boolean>;
  markRunning(outboxId: string): Promise<boolean>;
  markDone(outboxId: string): Promise<boolean>;
  markFailedOrRetry(
    outboxId: string,
    errorMessage: string,
    retryDelayMs: number,
    options?: { allowRetry?: boolean }
  ): Promise<JobOutboxStatus>;
  findById(outboxId: string): Promise<JobOutboxRecord | null>;
  findActiveByDocumentId(documentId: string): Promise<JobOutboxRecord | null>;
}

export const JOB_OUTBOX_REPOSITORY = Symbol('JOB_OUTBOX_REPOSITORY');

/** Pushes due outbox rows into Valkey/BullMQ. */
export interface JobOutboxRelay {
  relayOnce(): Promise<number>;
}

export const JOB_OUTBOX_RELAY = Symbol('JOB_OUTBOX_RELAY');

export const CLOCK = Symbol('CLOCK');
export const ID_GENERATOR = Symbol('ID_GENERATOR');
export const DOCUMENT_REPOSITORY = Symbol('DOCUMENT_REPOSITORY');
export const TAXONOMY_REPOSITORY = Symbol('TAXONOMY_REPOSITORY');
export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');
export const EXTRACTION_PORT = Symbol('EXTRACTION_PORT');
export const E_INVOICE_VALIDATION_PORT = Symbol('E_INVOICE_VALIDATION_PORT');
export const EMBEDDING_PORT = Symbol('EMBEDDING_PORT');
export const LABEL_EMBEDDING_REPOSITORY = Symbol('LABEL_EMBEDDING_REPOSITORY');
export const SEARCH_PORT = Symbol('SEARCH_PORT');
export const FOLDER_REPOSITORY = Symbol('FOLDER_REPOSITORY');
export const DUPLICATE_REPOSITORY = Symbol('DUPLICATE_REPOSITORY');
export const DUPLICATE_STACK_REPOSITORY = Symbol('DUPLICATE_STACK_REPOSITORY');
export const DUPLICATE_PAIR_LABEL_REPOSITORY = Symbol('DUPLICATE_PAIR_LABEL_REPOSITORY');

/** One schema-field model that can be tried: an implementation with its pinned artifact. */
export interface FieldModel {
  implementationId: string;
  artifactId: string | null;
  artifactDigest: string | null;
  encoderSpaceId: string | null;
}

export interface FieldModelCatalogEntry extends FieldModel {
  /** Why it may not be activated; empty for models that may run in production. */
  releaseBlockers: string[];
}

/** A document with values a person confirmed, grouped by the active schema that owns the fields. */
export interface FieldModelCase {
  documentId: string;
  schemaId: string;
  schemaName: string;
  fields: {
    key: string;
    label: string;
    fieldType: string;
    /** `absent`: a person confirmed that the document has no such value. */
    expected: 'value' | 'absent';
    /** Whether the confirmed value replaced a recognized one. */
    corrected: boolean;
  }[];
}

/** Verdicts only: neither the confirmed nor the answered value leaves the core. */
export interface FieldModelVerdict {
  key: string;
  /** Best answer of the model, whatever its confidence. */
  bestCorrect: boolean;
  bestConfidence: number | null;
  /** What processing would have written without a person, label search fallback included. */
  written: boolean;
  writtenCorrect: boolean;
}

export const FIELD_MODEL_TRIAL_PORT = Symbol('FIELD_MODEL_TRIAL_PORT');

/**
 * Dry run of schema-field models against confirmed values. Uses the decision code of real
 * processing, never writes to a document, and never shows a model the document's own answers.
 */
export interface FieldModelTrialPort {
  models(): Promise<FieldModelCatalogEntry[]>;
  cases(userId: string): Promise<FieldModelCase[]>;
  /**
   * Null when the document or its layout is gone. Throws MlPlanUnavailableError when the worker
   * cannot serve exactly this model.
   */
  evaluate(input: {
    userId: string;
    documentId: string;
    schemaId: string;
    model: FieldModel;
    /** False: as for a new schema, without values confirmed in other documents. */
    withExamples: boolean;
  }): Promise<{ verdicts: FieldModelVerdict[]; durationMs: number } | null>;
}
