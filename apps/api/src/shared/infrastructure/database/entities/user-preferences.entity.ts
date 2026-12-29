// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryColumn } from 'typeorm';

import { UserEntity } from './user.entity.js';
import { UserPreferenceRequiredLabelsEntity } from './user-preference-required-labels.entity.js';

@Entity('user_preferences', { schema: 'public' })
export class UserPreferencesEntity {
  @PrimaryColumn('text', { name: 'user_id' })
  userId: string;

  @Column('text', {
    name: 'preferred_extractor_engine',
    default: () => "'pipeline'",
  })
  preferredExtractorEngine: string;

  @Column('boolean', {
    name: 'use_arena_winner_as_default',
    default: () => 'false',
  })
  useArenaWinnerAsDefault: boolean;

  @Column('text', { name: 'arena_winner_engine', nullable: true })
  arenaWinnerEngine: string | null;

  @Column('timestamp with time zone', {
    name: 'updated_at',
    default: () => 'now()',
  })
  updatedAt: Date;

  @Column('text', { name: 'preferred_chat_provider', nullable: true })
  preferredChatProvider: string | null;

  @Column('boolean', {
    name: 'field_extraction_confidence_gate_enabled',
    default: () => 'true',
  })
  fieldExtractionConfidenceGateEnabled: boolean;

  @Column('real', {
    name: 'label_near_similarity_threshold',
    precision: 24,
    default: () => '0.62',
  })
  labelNearSimilarityThreshold: number;

  @Column('boolean', {
    name: 'advanced_features_enabled',
    default: () => 'false',
  })
  advancedFeaturesEnabled: boolean;

  @Column('text', {
    name: 'theme_preference',
    default: () => "'system'",
  })
  themePreference: string;

  @Column('text', { name: 'locale', nullable: true })
  locale: string | null;

  @Column('text', { name: 'documents_view', nullable: true })
  documentsView: string | null;

  @Column('text', { name: 'labels_view', nullable: true })
  labelsView: string | null;

  @Column('text', { name: 'schemas_view', nullable: true })
  schemasView: string | null;

  @Column('text', { name: 'connectors_view', nullable: true })
  connectorsView: string | null;

  @Column('text', { name: 'connector_sides', array: true, nullable: true })
  connectorSides: string[] | null;

  @Column('boolean', { name: 'setup_seen', default: false })
  setupSeen: boolean;

  @Column('text', { name: 'document_chat_cloud_base_url', nullable: true })
  documentChatCloudBaseUrl: string | null;

  @Column('bytea', { name: 'document_chat_cloud_api_key_encrypted', nullable: true })
  documentChatCloudApiKeyEncrypted: Buffer | null;

  @OneToMany(
    () => UserPreferenceRequiredLabelsEntity,
    (requiredLabels) => requiredLabels.userPreferences
  )
  requiredLabels: UserPreferenceRequiredLabelsEntity[];

  @OneToOne(() => UserEntity, (user) => user.userPreferences, {
    onDelete: 'CASCADE',
    createForeignKeyConstraints: false,
  })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user: UserEntity;
}
