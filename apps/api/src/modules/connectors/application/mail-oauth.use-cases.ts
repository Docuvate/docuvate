// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';

import { ValidationError } from '../../../shared/domain/errors.js';
import {
  parseNumber,
  parseOptionalString,
  recordFromUnknown,
} from '../../../shared/domain/row-parse.js';
import {
  CONNECTOR_INSTALLATION_REPOSITORY,
  CONNECTOR_REGISTRY,
  type ConnectorInstallationRepository,
  type ConnectorRegistryPort,
} from '../domain/connector.ports.js';
import type { ConnectorPluginId } from '../domain/connector.types.js';
import {
  connectorOAuthRedirectUri,
  mailOAuthConfig,
} from '../infrastructure/adapters/mail/mail-oauth.config.js';
import { newPkcePair } from '../infrastructure/adapters/mail/mail-oauth.pkce.js';
import {
  decodeMailOAuthState,
  encodeMailOAuthState,
  newOAuthNonce,
} from '../infrastructure/adapters/mail/mail-oauth.state.js';
import { connectorFetch } from '../infrastructure/adapters/shared/connector-http.js';

type MailPluginId = Extract<ConnectorPluginId, 'gmail' | 'outlook'>;

@Injectable()
export class StartMailOAuthUseCase {
  execute(input: {
    pluginId: MailPluginId;
    userId: string;
    actorId: string;
    displayName: string;
    accountHint?: string;
    settings?: Record<string, string>;
  }): { authorizationUrl: string } {
    const displayName = input.displayName.trim();
    if (!displayName) {
      throw new ValidationError('connectors.errors.displayNameRequired');
    }
    const config = mailOAuthConfig(input.pluginId);
    if (!config) {
      throw new ValidationError('connectors.errors.oauthNotConfigured');
    }
    const { codeVerifier, codeChallenge } = newPkcePair();
    const state = encodeMailOAuthState({
      pluginId: input.pluginId,
      userId: input.userId,
      actorId: input.actorId,
      displayName,
      accountHint: input.accountHint?.trim() ?? undefined,
      settings: pickAccountSettings(input.settings),
      nonce: newOAuthNonce(),
      codeVerifier,
      issuedAtMs: Date.now(),
    });
    const redirectUri = connectorOAuthRedirectUri();
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: config.scopes.join(' '),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    for (const [key, value] of Object.entries(config.extraAuthorizeParams ?? {})) {
      params.set(key, value);
    }
    return { authorizationUrl: `${config.authorizationEndpoint}?${params.toString()}` };
  }
}

const ACCOUNT_SETTING_KEYS = ['folder', 'import_since', 'target_folder_id', 'label_ids'] as const;

function pickAccountSettings(
  input: Record<string, string> | undefined
): Record<string, string> | undefined {
  if (!input) return undefined;
  const picked: Record<string, string> = {};
  for (const key of ACCOUNT_SETTING_KEYS) {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value) picked[key] = value.slice(0, 500);
  }
  return Object.keys(picked).length > 0 ? picked : undefined;
}

/** The mailbox address behind an access token; it tells apart several accounts of one provider. */
async function fetchAccountEmail(
  pluginId: MailPluginId,
  accessToken: string
): Promise<string | null> {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const url =
    pluginId === 'gmail'
      ? 'https://gmail.googleapis.com/gmail/v1/users/me/profile'
      : 'https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName';
  const response = await connectorFetch(url, { headers });
  if (!response.ok) return null;
  const row = recordFromUnknown(await response.json());
  const email =
    pluginId === 'gmail'
      ? parseOptionalString(row?.emailAddress)
      : (parseOptionalString(row?.mail) ?? parseOptionalString(row?.userPrincipalName));
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return null;
  return normalized;
}

function parseTokenResponse(value: unknown): {
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: number | null;
} {
  const row = recordFromUnknown(value);
  if (!row) {
    return { accessToken: null, refreshToken: null, expiresIn: null };
  }
  const accessToken = parseOptionalString(row.access_token);
  const refreshToken = parseOptionalString(row.refresh_token);
  const expiresIn = parseNumber(row.expires_in, Number.NaN);
  return {
    accessToken,
    refreshToken,
    expiresIn: Number.isFinite(expiresIn) ? expiresIn : null,
  };
}

@Injectable()
export class CompleteMailOAuthUseCase {
  constructor(
    @Inject(CONNECTOR_REGISTRY) private readonly registry: ConnectorRegistryPort,
    @Inject(CONNECTOR_INSTALLATION_REPOSITORY)
    private readonly installations: ConnectorInstallationRepository
  ) {}

  async execute(input: {
    code: string;
    state: string;
    /** The person signed in to the browser that returns from the provider. */
    actorId: string | null;
  }): Promise<{ installationId: string; pluginId: MailPluginId }> {
    const payload = decodeMailOAuthState(input.state);
    if (payload === null) {
      throw new ValidationError('connectors.errors.oauthStateInvalid');
    }
    if (payload.actorId !== input.actorId) {
      throw new ValidationError('connectors.errors.oauthStateInvalid');
    }
    const config = mailOAuthConfig(payload.pluginId);
    if (!config) {
      throw new ValidationError('connectors.errors.oauthNotConfigured');
    }
    const redirectUri = connectorOAuthRedirectUri();
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: input.code,
      redirect_uri: redirectUri,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code_verifier: payload.codeVerifier,
    });
    const tokenResponse = await connectorFetch(config.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!tokenResponse.ok) {
      throw new ValidationError('connectors.errors.oauthTokenExchangeFailed');
    }
    const tokens = parseTokenResponse(await tokenResponse.json());
    const accessToken = tokens.accessToken?.trim() ?? '';
    if (!accessToken) {
      throw new ValidationError('connectors.errors.oauthTokenMissing');
    }
    const plugin = this.registry.getPlugin(payload.pluginId);
    if (!plugin) {
      throw new ValidationError('connectors.errors.oauthPluginMissing');
    }
    const credentials: Record<string, string> = {
      access_token: accessToken,
    };
    const refreshToken = tokens.refreshToken?.trim() ?? '';
    if (refreshToken) {
      credentials.refresh_token = refreshToken;
    }
    if (tokens.expiresIn != null) {
      credentials.expires_at = String(Date.now() + tokens.expiresIn * 1000);
    }
    if (payload.accountHint) {
      credentials.account_hint = payload.accountHint;
    }
    Object.assign(credentials, pickAccountSettings(payload.settings));
    const accountEmail = await fetchAccountEmail(payload.pluginId, accessToken);
    if (accountEmail) {
      credentials.account_email = accountEmail;
    }
    const validation = await plugin.validateConfiguration(credentials);
    if (!validation.ok) {
      throw new ValidationError(validation.messageKey ?? 'connectors.errors.oauthValidationFailed');
    }
    // Connecting the same mailbox again replaces it; another mailbox of the same provider is added.
    if (accountEmail) {
      for (const existing of await this.installations.listForUser(payload.userId)) {
        if (existing.pluginId !== payload.pluginId) continue;
        const record = await this.installations.findByIdForUser(payload.userId, existing.id);
        if (record?.credentials.account_email === accountEmail) {
          await this.installations.deleteForUser(payload.userId, existing.id);
        }
      }
    }
    const displayName =
      accountEmail && !payload.displayName.toLowerCase().includes(accountEmail)
        ? `${payload.displayName} · ${accountEmail}`
        : payload.displayName;
    const installation = await this.installations.create({
      userId: payload.userId,
      pluginId: payload.pluginId,
      displayName,
      credentials,
    });
    return { installationId: installation.id, pluginId: payload.pluginId };
  }
}
