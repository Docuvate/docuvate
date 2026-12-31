// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Agent } from 'undici';

import {
  assertConnectorUrlAllowed,
  connectorLookup,
  ConnectorTargetBlockedError,
} from './connector-network-guard.js';

const DEFAULT_TIMEOUT_MS = 15_000;
const checkedTarget: object = { dispatcher: new Agent({ connect: { lookup: connectorLookup } }) };

export async function connectorFetch(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = init;
  const signal = AbortSignal.timeout(timeoutMs);
  return fetch(url, { ...rest, ...checkedTarget, signal });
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

export function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

export function joinUrl(base: string, path: string): string {
  const normalizedBase = trimTrailingSlash(base);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}
