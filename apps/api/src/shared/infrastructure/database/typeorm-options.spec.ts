// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it } from 'vitest';

import { TYPEORM_INITIAL_MIGRATION_NAME } from './initial-migration-name.js';
import { BASELINE_MARKER_MIGRATION_NAMES } from './migration-baseline-markers.js';
import { InitialSchema20261008120000 } from './migrations/20261008120000-initial-schema.js';
import { GlobalSearchSchema20261008130500 } from './migrations/20261008130500-global-search-schema.js';
import { DocumentFieldValuesBackfill20261008130600 } from './migrations/20261008130600-document-field-values-backfill.js';
import { SearchIndexBackfill20261008130700 } from './migrations/20261008130700-search-index-backfill.js';
import { SchemaNormalization3nf20261008131000 } from './migrations/20261008131000-schema-normalization-3nf.js';
import { AuthMfaPasskey20261008132100 } from './migrations/20261008132100-auth-mfa-passkey.js';
import { InstallationIam20261008132200 } from './migrations/20261008132200-installation-iam.js';
import { SavedViewsDashboard20261008133000 } from './migrations/20261008133000-saved-views-dashboard.js';
import { SftpIngress20261008133500 } from './migrations/20261008133500-sftp-ingress.js';
import { DocumentExtractedLayoutIr20261008213000 } from './migrations/20261008213000-document-extracted-layout-ir.js';
import { ConnectorPaperlessImport20261008234500 } from './migrations/20261008234500-connector-paperless-import.js';
import { CitedChat20261009120000 } from './migrations/20261009120000-cited-chat.js';
import { StaleChatGeneration20261009183000 } from './migrations/20261009183000-stale-chat-generation.js';
import { EmbeddingDensity20261010120000 } from './migrations/20261010120000-embedding-density.js';
import { EmbeddingDensityClassNiw20261010131500 } from './migrations/20261010131500-embedding-density-f32.js';
import { EmbeddingDensityReadinessSplit20261010140000 } from './migrations/20261010140000-embedding-density-readiness-split.js';
import { HeuristicFieldSuggestions20261010150000 } from './migrations/20261010150000-heuristic-field-suggestions.js';
import { PurgeHeadingVendorSuggestions20261010153000 } from './migrations/20261010153000-purge-heading-vendor-suggestions.js';
import { Corrections20261011180000 } from './migrations/20261011180000-corrections.js';
import { RepairPeriodDuplicateStacks20261011200000 } from './migrations/20261011200000-repair-period-duplicate-stacks.js';
import { DuplicatePairLabels20261011210000 } from './migrations/20261011210000-duplicate-pair-labels.js';
import { DocumentRepresentation20261012120000 } from './migrations/20261012120000-document-representation.js';
import { FeatureFlags20261013120000 } from './migrations/20261013120000-feature-flags.js';
import { UserChatCloudLlm20261013120000 } from './migrations/20261013120000-user-chat-cloud-llm.js';
import { SmartDuplicates20261013180000 } from './migrations/20261013180000-smart-duplicates.js';
import { FeatureFlagMlKeys20261013200000 } from './migrations/20261013200000-feature-flag-ml-keys.js';
import { DocumentExtractedFact20261013210000 } from './migrations/20261013210000-document-extracted-fact.js';
import { FeatureFlagLearnedValueTypes20261013220000 } from './migrations/20261013220000-feature-flag-learned-value-types.js';
import { ExactFactAnswerAbstention20261013230000 } from './migrations/20261013230000-exact-fact-answer-abstention.js';
import { DocumentRecognizedFieldExtractionAttempt20261014120000 } from './migrations/20261014120000-document-recognized-field-extraction-attempt.js';
import { RepairHashOnlyDuplicateStacks20261014140000 } from './migrations/20261014140000-repair-hash-only-duplicate-stacks.js';
import { MappeDefaultRootFolders20261014150000 } from './migrations/20261014150000-mappe-default-root-folders.js';
import { SplitDuplicateStacksByContentHash20261014160000 } from './migrations/20261014160000-split-duplicate-stacks-by-content-hash.js';
import { DocumentRecognizedFieldExtractorVersion20261014170000 } from './migrations/20261014170000-document-recognized-field-extractor-version.js';
import { DocumentExtractionFailureHeuristicVersion20261015120000 } from './migrations/20261015120000-document-extraction-failure-heuristic-version.js';
import { DocumentPreviewStorage20261015180000 } from './migrations/20261015180000-document-preview-storage.js';
import { PurgeCentroidLabelSuggestions20261015193000 } from './migrations/20261015193000-purge-centroid-label-suggestions.js';
import { PurgeVocabularyLabelSuggestions20261015200000 } from './migrations/20261015200000-purge-vocabulary-label-suggestions.js';
import { LabelClusterDocumentExclusions20261017120000 } from './migrations/20261017120000-label-cluster-document-exclusions.js';
import { InstallationPasswordPolicy20261018120000 } from './migrations/20261018120000-installation-password-policy.js';
import { FoldersOnlyRemoveMappen20261018140000 } from './migrations/20261018140000-folders-only-remove-mappen.js';
import { DocumentExtractionImages20261018150000 } from './migrations/20261018150000-document-extraction-images.js';
import { ConnectorNamedConnectionsSourceScope20261018160000 } from './migrations/20261018160000-connector-named-connections-source-scope.js';
import { InstallationOidcProvider20261018170000 } from './migrations/20261018170000-installation-oidc-provider.js';
import { CorrespondentsToAbsenderField20261018180000 } from './migrations/20261018180000-correspondents-to-absender-field.js';
import { RecognizedFieldGateLabelPolarity20261018190000 } from './migrations/20261018190000-recognized-field-filter-and-gate-polarity.js';
import { DocumentFileSizeSavedViewDescription20261018190500 } from './migrations/20261018190500-document-file-size-saved-view-description.js';
import { ConnectorPaperlessImportRetry20261025120000 } from './migrations/20261025120000-connector-paperless-import-retry.js';
import { DocumentTagsUserConfirmed20261025210000 } from './migrations/20261025210000-document-tags-user-confirmed.js';
import { DocumentListPaginationIndexes20261026120000 } from './migrations/20261026120000-document-list-pagination-indexes.js';
import { ExtractionFieldConfirmations20261026130000 } from './migrations/20261026130000-extraction-field-confirmations.js';
import { DocumentExtractedTextHash20261026140000 } from './migrations/20261026140000-document-extracted-text-hash.js';
import { UserPreferencesFuzzyDuplicateDetection20261026150000 } from './migrations/20261026150000-user-preferences-fuzzy-duplicate-detection.js';
import { RepairBinDocumentFilenames20261026160000 } from './migrations/20261026160000-repair-bin-document-filenames.js';
import { SearchVocabularyMaintain20261027140000 } from './migrations/20261027140000-search-vocabulary-maintain.js';
import { SearchVocabularyBatchBackfill20261028120000 } from './migrations/20261028120000-search-vocabulary-batch-backfill.js';
import { SearchVocabularyDocFrequencyCorrect20261028140000 } from './migrations/20261028140000-search-vocabulary-doc-frequency-correct.js';
import { SearchVocabularyPruneStale20261028160000 } from './migrations/20261028160000-search-vocabulary-prune-stale.js';
import { SearchVocabularyDocumentTerms20261028180000 } from './migrations/20261028180000-search-vocabulary-document-terms.js';
import { DocumentRegions20261029120000 } from './migrations/20261029120000-document-regions.js';
import { WorkspaceMlSettings20261104090000 } from './migrations/20261104090000-workspace-ml-settings.js';
import { ExtractionFieldFeedbackPositions20261104120000 } from './migrations/20261104120000-extraction-field-feedback-positions.js';
import { JobOutbox20261105080000 } from './migrations/20261105080000-job-outbox.js';
import { DocumentFieldValuesUserConfirmed20261105120000 } from './migrations/20261105120000-document-field-values-user-confirmed.js';
import { DocumentRegionTableStructure20261106090000 } from './migrations/20261106090000-document-region-table-structure.js';
import { DocumentPageTransforms20261106180000 } from './migrations/20261106180000-document-page-transforms.js';
import { FieldSuggestionReject20261106190000 } from './migrations/20261106190000-field-suggestion-reject.js';
import { FieldSuggestionDecisionUserText20261107120000 } from './migrations/20261107120000-field-suggestion-decision-user-text.js';
import { ExtractionSchemas20261212120000 } from './migrations/20261212120000-extraction-schemas.js';
import { DocumentDataRevisions20261212130000 } from './migrations/20261212130000-document-data-revisions.js';
import { DocumentRegionBlocks20261215120000 } from './migrations/20261215120000-document-region-blocks.js';
import { PersonalAccessTokens20261216120000 } from './migrations/20261216120000-personal-access-tokens.js';
import { MailConnectors20261216170000 } from './migrations/20261216170000-mail-connectors.js';
import { SchemaCatalog20261217100000 } from './migrations/20261217100000-schema-catalog.js';
import { MarketplaceLabels20261217140000 } from './migrations/20261217140000-marketplace-labels.js';
import { AuditEvents20261217180000 } from './migrations/20261217180000-audit-events.js';
import { CalendarFeeds20261218090000 } from './migrations/20261218090000-calendar-feeds.js';
import { DeadlineReminders20261218120000 } from './migrations/20261218120000-deadline-reminders.js';
import { MlPipelineProfiles20261222120000 } from './migrations/20261222120000-ml-pipeline-profiles.js';
import { AutomationsAgents20261223090000 } from './migrations/20261223090000-automations-agents.js';
import { UserPreferencesDocumentsView20261224090000 } from './migrations/20261224090000-user-preferences-documents-view.js';
import { UserPreferencesSetupSeen20261224110000 } from './migrations/20261224110000-user-preferences-setup-seen.js';
import { DocumentEInvoices20261224210000 } from './migrations/20261224210000-document-e-invoices.js';
import { AutomationsCatalog20261225050000 } from './migrations/20261225050000-automations-catalog.js';
import { UserPreferencesListViews20261229160000 } from './migrations/20261229160000-user-preferences-list-views.js';
import { AutomationsRunAs20261229210000 } from './migrations/20261229210000-automations-run-as.js';
import { TenantRowSecurity20261230110000 } from './migrations/20261230110000-tenant-row-security.js';
import { RecoveryCodes20261230200000 } from './migrations/20261230200000-recovery-codes.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

const EXPECTED_MIGRATIONS = [
  InitialSchema20261008120000,
  GlobalSearchSchema20261008130500,
  DocumentFieldValuesBackfill20261008130600,
  SearchIndexBackfill20261008130700,
  SchemaNormalization3nf20261008131000,
  AuthMfaPasskey20261008132100,
  InstallationIam20261008132200,
  SavedViewsDashboard20261008133000,
  SftpIngress20261008133500,
  DocumentExtractedLayoutIr20261008213000,
  ConnectorPaperlessImport20261008234500,
  CitedChat20261009120000,
  StaleChatGeneration20261009183000,
  EmbeddingDensity20261010120000,
  EmbeddingDensityClassNiw20261010131500,
  EmbeddingDensityReadinessSplit20261010140000,
  HeuristicFieldSuggestions20261010150000,
  PurgeHeadingVendorSuggestions20261010153000,
  Corrections20261011180000,
  RepairPeriodDuplicateStacks20261011200000,
  DuplicatePairLabels20261011210000,
  DocumentRepresentation20261012120000,
  FeatureFlags20261013120000,
  UserChatCloudLlm20261013120000,
  SmartDuplicates20261013180000,
  FeatureFlagMlKeys20261013200000,
  DocumentExtractedFact20261013210000,
  FeatureFlagLearnedValueTypes20261013220000,
  ExactFactAnswerAbstention20261013230000,
  DocumentRecognizedFieldExtractionAttempt20261014120000,
  RepairHashOnlyDuplicateStacks20261014140000,
  MappeDefaultRootFolders20261014150000,
  SplitDuplicateStacksByContentHash20261014160000,
  DocumentRecognizedFieldExtractorVersion20261014170000,
  DocumentExtractionFailureHeuristicVersion20261015120000,
  DocumentPreviewStorage20261015180000,
  PurgeCentroidLabelSuggestions20261015193000,
  PurgeVocabularyLabelSuggestions20261015200000,
  LabelClusterDocumentExclusions20261017120000,
  InstallationPasswordPolicy20261018120000,
  FoldersOnlyRemoveMappen20261018140000,
  DocumentExtractionImages20261018150000,
  ConnectorNamedConnectionsSourceScope20261018160000,
  InstallationOidcProvider20261018170000,
  CorrespondentsToAbsenderField20261018180000,
  RecognizedFieldGateLabelPolarity20261018190000,
  DocumentFileSizeSavedViewDescription20261018190500,
  ConnectorPaperlessImportRetry20261025120000,
  DocumentTagsUserConfirmed20261025210000,
  DocumentListPaginationIndexes20261026120000,
  ExtractionFieldConfirmations20261026130000,
  DocumentExtractedTextHash20261026140000,
  UserPreferencesFuzzyDuplicateDetection20261026150000,
  RepairBinDocumentFilenames20261026160000,
  SearchVocabularyMaintain20261027140000,
  SearchVocabularyBatchBackfill20261028120000,
  SearchVocabularyDocFrequencyCorrect20261028140000,
  SearchVocabularyPruneStale20261028160000,
  SearchVocabularyDocumentTerms20261028180000,
  DocumentRegions20261029120000,
  WorkspaceMlSettings20261104090000,
  ExtractionFieldFeedbackPositions20261104120000,
  JobOutbox20261105080000,
  DocumentFieldValuesUserConfirmed20261105120000,
  DocumentRegionTableStructure20261106090000,
  DocumentPageTransforms20261106180000,
  FieldSuggestionReject20261106190000,
  FieldSuggestionDecisionUserText20261107120000,
  ExtractionSchemas20261212120000,
  DocumentDataRevisions20261212130000,
  DocumentRegionBlocks20261215120000,
  PersonalAccessTokens20261216120000,
  MailConnectors20261216170000,
  SchemaCatalog20261217100000,
  MarketplaceLabels20261217140000,
  AuditEvents20261217180000,
  CalendarFeeds20261218090000,
  DeadlineReminders20261218120000,
  MlPipelineProfiles20261222120000,
  AutomationsAgents20261223090000,
  UserPreferencesDocumentsView20261224090000,
  UserPreferencesSetupSeen20261224110000,
  DocumentEInvoices20261224210000,
  AutomationsCatalog20261225050000,
  UserPreferencesListViews20261229160000,
  AutomationsRunAs20261229210000,
  TenantRowSecurity20261230110000,
  RecoveryCodes20261230200000,
];

describe('buildTypeOrmOptions', () => {
  const prev = process.env['DATABASE_URL'];

  afterEach(() => {
    if (prev === undefined) {
      delete process.env['DATABASE_URL'];
    } else {
      process.env['DATABASE_URL'] = prev;
    }
  });

  it('requires DATABASE_URL', () => {
    delete process.env['DATABASE_URL'];
    expect(() => buildTypeOrmOptions()).toThrow(/DATABASE_URL/);
  });

  it('registers initial schema, global search, 3NF, MFA, IAM, saved views, SFTP ingress, layout IR, and Paperless connector migrations in order', () => {
    process.env['DATABASE_URL'] = 'postgresql://docuvate:docuvate@127.0.0.1:5432/docuvate';
    const opts = buildTypeOrmOptions();
    expect(opts.migrations).toEqual(EXPECTED_MIGRATIONS);
    expect(InitialSchema20261008120000.name).toBe(TYPEORM_INITIAL_MIGRATION_NAME);
  });

  it('keeps baseline schema markers aligned with registered migrations', () => {
    process.env['DATABASE_URL'] = 'postgresql://docuvate:docuvate@127.0.0.1:5432/docuvate';
    const registeredNames = EXPECTED_MIGRATIONS.map((ctor) => new ctor().name);
    expect([...BASELINE_MARKER_MIGRATION_NAMES]).toEqual(registeredNames);
  });
});
