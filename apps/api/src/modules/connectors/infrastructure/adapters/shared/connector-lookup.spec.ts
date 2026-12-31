// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { lookup } from 'node:dns/promises';
import { createServer, type Server } from 'node:net';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  mockDnsLookupAll,
  mockDnsLookupByHost,
} from '../../../../../test-support/dns-lookup.spec-util.js';
import { probeImapMailbox } from '../mail/imap-mail.runtime.js';
import { createS3ClientConfig } from '../s3/s3-client.factory.js';
import { guardedConnectorFetch } from './connector-http.js';

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(),
}));

/** The name answers with a public address first and with this computer from the second time on. */
function changingName(): void {
  let asked = 0;
  mockDnsLookupByHost(() => ({
    address: asked++ === 0 ? '93.184.216.34' : '127.0.0.1',
    family: 4,
  }));
}

describe('connectors connect to the address that was checked', () => {
  let server: Server;
  let port: number;
  let connections = 0;

  beforeAll(async () => {
    // Speaks neither HTTP nor IMAP: every client fails, but only after it has connected.
    server = createServer((socket) => {
      connections += 1;
      socket.on('error', () => undefined);
      socket.end('nothing here\r\n');
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    port = typeof address === 'object' && address ? address.port : 0;
  });

  beforeEach(() => {
    vi.mocked(lookup).mockReset();
    connections = 0;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  afterAll(() => {
    server.close();
  });

  const clients: [string, () => Promise<unknown>][] = [
    ['HTTP', () => guardedConnectorFetch(`http://name.example:${String(port)}/`)],
    [
      'IMAP',
      () =>
        probeImapMailbox({
          host: 'name.example',
          port: String(port),
          security: 'starttls',
          username: 'u',
          password: 'p',
        }),
    ],
    [
      'S3',
      () =>
        createS3ClientConfig({
          bucket: 'files',
          region: 'eu-central-1',
          access_key_id: 'k',
          secret_access_key: 's',
          endpoint: `http://name.example:${String(port)}`,
        }).client.bucketExists('files'),
    ],
  ];

  it.each(clients)('%s reaches a private address where that is allowed', async (_name, run) => {
    vi.stubEnv('DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS', 'true');
    mockDnsLookupAll([{ address: '127.0.0.1', family: 4 }]);
    await expect(run()).rejects.toThrow();
    expect(connections).toBeGreaterThan(0);
  });

  it.each(clients)('%s does not follow a name that changes its address', async (name, run) => {
    vi.stubEnv('DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS', 'false');
    changingName();
    // The S3 client has no check before it connects, so its first answer is already the private one.
    if (name === 'S3') await lookup('name.example', { all: true });
    await expect(run()).rejects.toThrow();
    expect(connections).toBe(0);
  });
});
