// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';

import { USER_PREFERENCES_REPOSITORY } from '../../../shared/domain/ports.js';
import {
  createUserPreferencesEntity,
  createUserPreferencesRepositoryStub,
} from '../../../test-support/user-preferences-repository.stub.js';
import { ResolveFeatureFlagsUseCase } from '../../feature-flags/application/resolve-feature-flags.use-case.js';
import { GetUserSettingsUseCase, UpdateUserSettingsUseCase } from './settings.use-cases.js';

async function update() {
  const upsert = vi.fn();
  const setDocumentsView = vi.fn();
  const setListPreferences = vi.fn();
  const setSetupSeen = vi.fn();
  const setThemePreference = vi.fn();
  const prefs = createUserPreferencesRepositoryStub({
    upsert,
    setDocumentsView,
    setListPreferences,
    setSetupSeen,
    setThemePreference,
  });
  const moduleRef = await Test.createTestingModule({
    providers: [
      UpdateUserSettingsUseCase,
      { provide: USER_PREFERENCES_REPOSITORY, useValue: prefs },
      { provide: ResolveFeatureFlagsUseCase, useValue: { execute: vi.fn() } },
    ],
  }).compile();
  return {
    upsert,
    setDocumentsView,
    setListPreferences,
    setSetupSeen,
    setThemePreference,
    useCase: moduleRef.get(UpdateUserSettingsUseCase),
  };
}

describe('last view on the documents', () => {
  it('is read from the person, everything else from the workspace', async () => {
    const prefs = createUserPreferencesRepositoryStub({
      getForUser: vi.fn((id: string) =>
        Promise.resolve(
          id === 'team'
            ? createUserPreferencesEntity({ themePreference: 'dark', documentsView: 'data' })
            : createUserPreferencesEntity({ themePreference: 'light', documentsView: 'folders' })
        )
      ),
    });
    const { row } = await new GetUserSettingsUseCase(prefs).execute('team', 'person');
    expect(row).toMatchObject({ themePreference: 'light', documentsView: 'folders' });
  });

  it('is saved for the person and leaves the settings of the workspace alone', async () => {
    const { upsert, setDocumentsView, useCase } = await update();
    await useCase.execute('team', 'person', {
      themePreference: undefined,
      documentsView: 'deadlines',
    });
    expect(setDocumentsView).toHaveBeenCalledWith('person', 'deadlines');
    expect(upsert).not.toHaveBeenCalled();
  });

  it('is not touched when another setting changes', async () => {
    const { upsert, setDocumentsView, useCase } = await update();
    await useCase.execute('team', 'person', { advancedFeaturesEnabled: false });
    expect(upsert).toHaveBeenCalledWith('team', { advancedFeaturesEnabled: false });
    expect(setDocumentsView).not.toHaveBeenCalled();
  });

  it('keeps the appearance for the person: one member must not change it for all', async () => {
    const { upsert, setThemePreference, useCase } = await update();
    await useCase.execute('team', 'person', { themePreference: 'dark' });
    expect(setThemePreference).toHaveBeenCalledWith('person', 'dark');
    expect(upsert).not.toHaveBeenCalled();
  });

  it('keeps the set-up for the person, also when it is to show again', async () => {
    const { upsert, setSetupSeen, useCase } = await update();
    await useCase.execute('team', 'person', { setupSeen: true });
    await useCase.execute('team', 'person', { setupSeen: false });
    expect(setSetupSeen.mock.calls).toEqual([
      ['person', true],
      ['person', false],
    ]);
    expect(upsert).not.toHaveBeenCalled();
  });
});

describe('views on labels, schemas and connectors', () => {
  it('are read from the person, not from the workspace', async () => {
    const prefs = createUserPreferencesRepositoryStub({
      getForUser: vi.fn((id: string) =>
        Promise.resolve(
          id === 'team'
            ? createUserPreferencesEntity({ labelsView: 'list', connectorSides: ['sink'] })
            : createUserPreferencesEntity({ labelsView: 'cards', connectorSides: ['source'] })
        )
      ),
    });
    const { row } = await new GetUserSettingsUseCase(prefs).execute('team', 'person');
    expect(row).toMatchObject({ labelsView: 'cards', connectorSides: ['source'] });
  });

  it('are saved for the person, also when the filter is taken off', async () => {
    const { upsert, setListPreferences, useCase } = await update();
    await useCase.execute('team', 'person', { connectorSides: [] });
    expect(setListPreferences).toHaveBeenCalledWith(
      'person',
      expect.objectContaining({ connectorSides: [], labelsView: undefined })
    );
    expect(upsert).not.toHaveBeenCalled();
  });

  it('are not touched when another setting changes', async () => {
    const { setListPreferences, useCase } = await update();
    await useCase.execute('team', 'person', { themePreference: 'dark' });
    expect(setListPreferences).not.toHaveBeenCalled();
  });
});
