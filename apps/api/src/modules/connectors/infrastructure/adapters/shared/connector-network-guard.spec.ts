// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { lookup } from 'node:dns/promises';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  mockDnsLookupAll,
  mockDnsLookupByHost,
} from '../../../../../test-support/dns-lookup.spec-util.js';
import { guardedConnectorFetch } from './connector-http.js';
import {
  assertConnectorHostAllowed,
  assertConnectorUrlAllowed,
  classifyConnectorAddress,
  ConnectorTargetBlockedError,
} from './connector-network-guard.js';

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(),
}));

describe('connector-network-guard', () => {
  beforeEach(() => {
    vi.mocked(lookup).mockReset();
    delete process.env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS'];
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS'];
  });

  it.each([
    ['169.254.169.254', 'metadata'],
    ['0.0.0.0', 'metadata'],
    ['100.100.100.200', 'metadata'],
    ['fe80::1', 'metadata'],
    ['fd00:ec2::254', 'metadata'],
    ['::ffff:169.254.169.254', 'metadata'],
    ['127.0.0.1', 'private'],
    ['127.8.0.3', 'private'],
    ['10.1.2.3', 'private'],
    ['172.20.0.1', 'private'],
    ['192.168.20.236', 'private'],
    ['100.64.0.1', 'private'],
    ['::1', 'private'],
    ['fd12:3456::1', 'private'],
    ['::ffff:10.0.0.1', 'private'],
    ['172.32.0.1', 'public'],
    ['8.8.8.8', 'public'],
    ['2606:4700::1111', 'public'],
  ])('classifies %s as %s', (ip, expected) => {
    expect(classifyConnectorAddress(ip)).toBe(expected);
  });

  it('always refuses metadata addresses, even with private networks allowed', async () => {
    process.env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS'] = 'true';
    await expect(assertConnectorHostAllowed('169.254.169.254')).rejects.toMatchObject({
      reason: 'metadata',
    });
  });

  it('allows private networks by default (self-hosted)', async () => {
    mockDnsLookupAll([{ address: '192.168.1.10', family: 4 }]);
    await expect(assertConnectorHostAllowed('nas.local')).resolves.toBeUndefined();
  });

  it('refuses private networks when DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS=false', async () => {
    process.env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS'] = 'false';
    mockDnsLookupAll([
      { address: '93.184.216.34', family: 4 },
      { address: '10.0.0.5', family: 4 },
    ]);
    await expect(assertConnectorHostAllowed('mixed.example')).rejects.toMatchObject({
      reason: 'private',
      host: 'mixed.example',
    });
  });

  it('refuses unresolvable hosts', async () => {
    vi.mocked(lookup).mockRejectedValue(new Error('ENOTFOUND'));
    await expect(assertConnectorHostAllowed('nope.invalid')).rejects.toMatchObject({
      reason: 'unresolved',
    });
  });

  it('refuses non-http URLs', async () => {
    await expect(assertConnectorUrlAllowed('file:///etc/passwd')).rejects.toBeInstanceOf(
      ConnectorTargetBlockedError
    );
  });

  it('re-checks every redirect hop', async () => {
    process.env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS'] = 'false';
    mockDnsLookupByHost((host) =>
      host === 'public.example'
        ? { address: '93.184.216.34', family: 4 }
        : { address: '127.0.0.1', family: 4 }
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(null, { status: 302, headers: { location: 'http://internal.example/admin' } })
      );
    vi.stubGlobal('fetch', fetchMock);
    await expect(guardedConnectorFetch('https://public.example/api')).rejects.toMatchObject({
      reason: 'private',
      host: 'internal.example',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns non-redirect responses', async () => {
    mockDnsLookupAll([{ address: '93.184.216.34', family: 4 }]);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('ok', { status: 200 })));
    const res = await guardedConnectorFetch('https://public.example/api');
    expect(res.status).toBe(200);
  });
});
