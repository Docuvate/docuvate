// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ServiceUnavailableError, ValidationError } from '../../../../../shared/domain/errors.js';
import { probeSftpFetchHost } from './sftp-fetch.connector.js';

const input = (host: string) => ({ host, port: '22', username: 'demo' });

async function failure(host: string): Promise<unknown> {
  try {
    await probeSftpFetchHost(input(host));
  } catch (err: unknown) {
    return err;
  }
  return null;
}

describe('probeSftpFetchHost', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('rejects private addresses before calling the gateway', async () => {
    vi.stubEnv('DOCUVATE_MULTI_TENANT', 'true');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const err = await failure('10.0.0.1');
    expect(err).toBeInstanceOf(ValidationError);
    expect(err).toMatchObject({ detailKey: 'connectors.errors.targetNotAllowed' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reports a busy tenant when the gateway answers 429', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 }))
    );
    const err = await failure('1.1.1.1');
    expect(err).toBeInstanceOf(ServiceUnavailableError);
    expect(err).toMatchObject({ detailKey: 'connectors.errors.sftpBusy' });
  });

  it('reports an unreachable server when the gateway cannot connect', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('probe failed', { status: 502 }))
    );
    const err = await failure('1.1.1.1');
    expect(err).toBeInstanceOf(ValidationError);
    expect(err).toMatchObject({ detailKey: 'connectors.errors.sftpConnectionFailed' });
  });

  it('reports the gateway as unavailable when it is not running', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const err = await failure('1.1.1.1');
    expect(err).toBeInstanceOf(ServiceUnavailableError);
    expect(err).toMatchObject({ detailKey: 'connectors.errors.sftpGatewayUnavailable' });
  });
});
