// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  parseNumber,
  parseString,
  recordFromUnknown,
} from '../../../../../shared/domain/row-parse.js';
import type { ConnectorConfigurationInput } from '../../../domain/connector.types.js';
import { readConnectorConfigString } from '../shared/connector-config-string.js';
import { connectorFetch } from '../shared/connector-http.js';
import { mailOAuthConfig } from './mail-oauth.config.js';

/** A token that ends within this window is renewed before it is used. */
const RENEW_WITHIN_MS = 120_000;

export function accessTokenNeedsRefresh(
  credentials: ConnectorConfigurationInput,
  now = Date.now()
): boolean {
  if (!readConnectorConfigString(credentials, 'refresh_token')) return false;
  const expiresAt = Number(readConnectorConfigString(credentials, 'expires_at'));
  return !Number.isFinite(expiresAt) || expiresAt - now < RENEW_WITHIN_MS;
}

/** Exchanges the refresh token for a new access token; returns the credentials to store, or null on failure. */
export async function refreshMailCredentials(
  pluginId: 'gmail' | 'outlook',
  credentials: ConnectorConfigurationInput,
  now = Date.now()
): Promise<ConnectorConfigurationInput | null> {
  const config = mailOAuthConfig(pluginId);
  const refreshToken = readConnectorConfigString(credentials, 'refresh_token');
  if (!config || !refreshToken) return null;
  const response = await connectorFetch(config.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });
  if (!response.ok) return null;
  const body = recordFromUnknown(await response.json());
  const accessToken = parseString(body?.access_token).trim();
  if (!accessToken) return null;
  const expiresIn = parseNumber(body?.expires_in, 3600);
  return {
    ...credentials,
    access_token: accessToken,
    // Microsoft rotates the refresh token, Google keeps it.
    refresh_token: parseString(body?.refresh_token).trim() || refreshToken,
    expires_at: String(now + expiresIn * 1000),
  };
}
