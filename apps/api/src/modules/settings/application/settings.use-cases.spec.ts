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
  const prefs = createUserPreferencesRepositoryStub({ upsert, setDocumentsView });
  const moduleRef = await Test.createTestingModule({
    providers: [
      UpdateUserSettingsUseCase,
      { provide: USER_PREFERENCES_REPOSITORY, useValue: prefs },
      { provide: ResolveFeatureFlagsUseCase, useValue: { execute: vi.fn() } },
    ],
  }).compile();
  return { upsert, setDocumentsView, useCase: moduleRef.get(UpdateUserSettingsUseCase) };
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
    expect(row).toMatchObject({ themePreference: 'dark', documentsView: 'folders' });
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
    await useCase.execute('team', 'person', {
      themePreference: 'dark',
    });
    expect(upsert).toHaveBeenCalledWith('team', { themePreference: 'dark' });
    expect(setDocumentsView).not.toHaveBeenCalled();
  });
});
