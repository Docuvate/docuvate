// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial port doubles */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  ConnectorInstallationRepository,
  ConnectorRegistryPort,
} from '../domain/connector.ports.js';
import { CompleteMailOAuthUseCase, StartMailOAuthUseCase } from './mail-oauth.use-cases.js';

describe('mail OAuth sign-in', () => {
  const create = vi.fn().mockResolvedValue({ id: 'inst-1' });
  const fetchMock = vi.fn();
  const complete = new CompleteMailOAuthUseCase(
    {
      getPlugin: () => ({ validateConfiguration: () => Promise.resolve({ ok: true }) }),
    } as unknown as ConnectorRegistryPort,
    {
      listForUser: () => Promise.resolve([]),
      create,
    } as unknown as ConnectorInstallationRepository
  );

  function startedState(): string {
    const { authorizationUrl } = new StartMailOAuthUseCase().execute({
      pluginId: 'gmail',
      userId: 'workspace-1',
      actorId: 'person-1',
      displayName: 'Gmail',
    });
    return new URL(authorizationUrl).searchParams.get('state') ?? '';
  }

  beforeEach(() => {
    vi.stubEnv('DOCUVATE_GMAIL_OAUTH_CLIENT_ID', 'id');
    vi.stubEnv('DOCUVATE_GMAIL_OAUTH_CLIENT_SECRET', 'secret');
    fetchMock.mockImplementation((url: string | URL) =>
      Promise.resolve(
        Response.json(
          String(url).includes('/profile')
            ? { emailAddress: 'a@example.com' }
            : { access_token: 'at', expires_in: 3600 }
        )
      )
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('connects the mailbox to the workspace of the person who started', async () => {
    await complete.execute({ code: 'c', state: startedState(), actorId: 'person-1' });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'workspace-1' }));
  });

  it.each([['somebody else', 'person-2'], ['nobody', null]])(
    'refuses to finish when %s is signed in',
    async (_who, actorId) => {
      await expect(
        complete.execute({ code: 'c', state: startedState(), actorId })
      ).rejects.toThrow('connectors.errors.oauthStateInvalid');
      expect(fetchMock).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
    }
  );
});
