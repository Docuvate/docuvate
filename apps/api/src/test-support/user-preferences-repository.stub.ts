// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { vi } from 'vitest';

import type { UserPreferencesEntity, UserPreferencesRepository } from '../shared/domain/ports.js';

export function createUserPreferencesEntity(
  overrides: Partial<UserPreferencesEntity> = {}
): UserPreferencesEntity {
  return {
    userId: 'user',
    preferredExtractorEngine: 'default',
    useArenaWinnerAsDefault: false,
    arenaWinnerEngine: null,
    labelNearSimilarityThreshold: 0.7,
    fieldExtractionConfidenceGateEnabled: false,
    fieldExtractionRequiredLabelIds: [],
    advancedFeaturesEnabled: false,
    themePreference: 'system',
    locale: null,
    documentsView: null,
    labelsView: null,
    schemasView: null,
    connectorsView: null,
    connectorSides: null,
    setupSeen: false,
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

export function createUserPreferencesRepositoryStub(
  overrides: Partial<UserPreferencesRepository> = {}
): UserPreferencesRepository {
  return {
    getForUser: vi.fn().mockResolvedValue(createUserPreferencesEntity()),
    upsert: vi.fn(),
    setDocumentsView: vi.fn(),
    setListPreferences: vi.fn(),
    setSetupSeen: vi.fn(),
    setThemePreference: vi.fn(),
    recordArenaRating: vi.fn(),
    ...overrides,
  };
}
