// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { LookupAddress } from 'node:dns';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP, type LookupFunction } from 'node:net';

/**
 * Outbound guard for every connector that talks to a user-supplied host.
 *
 * Cloud-metadata and link-local addresses are always refused. Private, loopback and CGNAT ranges
 * are refused only when DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS is 0/false/no; self-hosted installs
 * keep the default and can reach a NAS or Paperless on the LAN. A hosted multi-tenant instance
 * must set it to false and should also restrict egress at the network layer.
 *
 * Clients connect with `connectorLookup`, so the address that was checked is the one they use.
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
async function resolveAllowed(host: string): Promise<LookupAddress[]> {
  const bare = host.trim().replace(/^\[|\]$/g, '');
  if (!bare) {
    throw new ConnectorTargetBlockedError('invalid', host);
  }
  const family = isIP(bare);
  if (family) {
    assertConnectorAddressAllowed(bare, host);
    return [{ address: bare, family }];
  }
  let records: LookupAddress[];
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
  return records;
}

export async function assertConnectorHostAllowed(host: string): Promise<void> {
  await resolveAllowed(host);
}

/** `lookup` for sockets: the connection goes to an address that passed the check, or nowhere. */
export const connectorLookup: LookupFunction = (hostname, options, callback) => {
  resolveAllowed(hostname).then(
    (records) => {
      const family = Number(String(options.family ?? 0).replace('IPv', ''));
      const wanted = family === 0 ? records : records.filter((r) => r.family === family);
      if (wanted.length === 0) {
        callback(new ConnectorTargetBlockedError('unresolved', hostname), '');
      } else if (options.all) {
        callback(null, wanted);
      } else {
        callback(null, wanted[0].address, wanted[0].family);
      }
    },
    (error: unknown) => {
      callback(error instanceof Error ? error : new Error(String(error)), '');
    }
  );
};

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
