// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

import { connectorFetch } from './connector-http.js';

/**
 * Outbound guard for every connector that talks to a user-supplied host.
 *
 * Cloud-metadata and link-local addresses are always refused. Private, loopback and CGNAT ranges
 * are refused only when DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS is 0/false/no; self-hosted installs
 * keep the default and can reach a NAS or Paperless on the LAN. A hosted multi-tenant instance
 * must set it to false and should also restrict egress at the network layer, because a client
 * library may resolve the host again after this check (DNS rebinding).
 */
type ConnectorAddressClass = 'metadata' | 'private' | 'public';

export class ConnectorTargetBlockedError extends Error {
  constructor(
    readonly reason: 'metadata' | 'private' | 'unresolved' | 'invalid',
    readonly host: string
  ) {
    super(`connector target ${host} not allowed (${reason})`);
    this.name = 'ConnectorTargetBlockedError';
  }
}

export const CONNECTOR_TARGET_NOT_ALLOWED_KEY = 'connectors.errors.targetNotAllowed';

const METADATA = new BlockList();
METADATA.addSubnet('0.0.0.0', 8, 'ipv4');
METADATA.addSubnet('169.254.0.0', 16, 'ipv4');
METADATA.addAddress('100.100.100.200', 'ipv4'); // Alibaba Cloud metadata
METADATA.addSubnet('fe80::', 10, 'ipv6');
METADATA.addAddress('fd00:ec2::254', 'ipv6'); // AWS IMDS over IPv6
METADATA.addAddress('::', 'ipv6');

const PRIVATE = new BlockList();
PRIVATE.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('100.64.0.0', 10, 'ipv4');
PRIVATE.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE.addSubnet('198.18.0.0', 15, 'ipv4');
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addSubnet('fc00::', 7, 'ipv6');

function unmapIpv4(ip: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  return mapped?.[1] ?? ip;
}

export function classifyConnectorAddress(address: string): ConnectorAddressClass {
  const ip = unmapIpv4(address.replace(/^\[|\]$/g, ''));
  const family = isIP(ip);
  if (family === 0) {
    throw new ConnectorTargetBlockedError('invalid', address);
  }
  const type = family === 4 ? 'ipv4' : 'ipv6';
  if (METADATA.check(ip, type)) return 'metadata';
  if (PRIVATE.check(ip, type)) return 'private';
  return 'public';
}

export function allowPrivateConnectorNetworks(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env['DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS']?.trim().toLowerCase();
  if (raw === undefined || raw === '') {
    // Hosted multi-tenant instances must never reach their own network on a user's behalf.
    const multiTenant = env['DOCUVATE_MULTI_TENANT']?.trim().toLowerCase();
    return !(multiTenant === '1' || multiTenant === 'true' || multiTenant === 'yes');
  }
  return raw === '1' || raw === 'true' || raw === 'yes';
}

function assertConnectorAddressAllowed(address: string, host = address): void {
  const kind = classifyConnectorAddress(address);
  if (kind === 'metadata') {
    throw new ConnectorTargetBlockedError('metadata', host);
  }
  if (kind === 'private' && !allowPrivateConnectorNetworks()) {
    throw new ConnectorTargetBlockedError('private', host);
  }
}

/** Resolves `host` and refuses it when any address it resolves to is not allowed. */
export async function assertConnectorHostAllowed(host: string): Promise<void> {
  const bare = host.trim().replace(/^\[|\]$/g, '');
  if (!bare) {
    throw new ConnectorTargetBlockedError('invalid', host);
  }
  if (isIP(unmapIpv4(bare))) {
    assertConnectorAddressAllowed(bare, host);
    return;
  }
  let records: { address: string }[];
  try {
    records = await lookup(bare, { all: true, verbatim: true });
  } catch {
    throw new ConnectorTargetBlockedError('unresolved', host);
  }
  if (records.length === 0) {
    throw new ConnectorTargetBlockedError('unresolved', host);
  }
  for (const record of records) {
    assertConnectorAddressAllowed(record.address, host);
  }
}

export async function assertConnectorUrlAllowed(url: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new ConnectorTargetBlockedError('invalid', url);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ConnectorTargetBlockedError('invalid', url);
  }
  await assertConnectorHostAllowed(parsed.hostname);
  return parsed;
}

const MAX_REDIRECT_HOPS = 3;

/** `connectorFetch` that checks the target and every redirect hop before connecting. */
export async function guardedConnectorFetch(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    await assertConnectorUrlAllowed(current);
    const response = await connectorFetch(current, { ...init, redirect: 'manual' });
    const location = response.headers.get('location');
    if (response.status < 300 || response.status >= 400 || !location) {
      return response;
    }
    current = new URL(location, current).toString();
  }
  throw new ConnectorTargetBlockedError('invalid', current);
}
