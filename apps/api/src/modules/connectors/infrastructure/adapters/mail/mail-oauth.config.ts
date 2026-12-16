// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ConnectorPluginId } from '../../../domain/connector.types.js';

interface MailOAuthProviderConfig {
  clientId: string;
  clientSecret: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  scopes: string[];
  extraAuthorizeParams?: Record<string, string>;
}

function env(name: string): string | undefined {
  const value = process.env[name]?.trim();
  if (!value) {
    return undefined;
  }
  return value;
}

type MailOAuthProvider = Extract<ConnectorPluginId, 'gmail' | 'outlook'>;

interface MailOAuthAppCredentials {
  clientId: string;
  clientSecret: string;
}

/** Client credentials an administrator entered in the app; they win over the environment. */
const appCredentials = new Map<MailOAuthProvider, MailOAuthAppCredentials>();

export function setMailOAuthAppCredentials(
  provider: MailOAuthProvider,
  credentials: MailOAuthAppCredentials | null
): void {
  if (credentials) appCredentials.set(provider, credentials);
  else appCredentials.delete(provider);
}

function envCredentials(provider: MailOAuthProvider): MailOAuthAppCredentials | null {
  const [idVar, secretVar] = mailOAuthEnvVarNames(provider);
  const clientId = env(idVar);
  const clientSecret = env(secretVar);
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

function credentialsFor(provider: MailOAuthProvider): MailOAuthAppCredentials | null {
  return appCredentials.get(provider) ?? envCredentials(provider);
}

/** Where the client credentials of a provider come from right now. */
export function mailOAuthSource(provider: MailOAuthProvider): 'app' | 'env' | null {
  if (appCredentials.has(provider)) return 'app';
  return envCredentials(provider) ? 'env' : null;
}

const GMAIL_OAUTH_ENV_VARS = [
  'DOCUVATE_GMAIL_OAUTH_CLIENT_ID',
  'DOCUVATE_GMAIL_OAUTH_CLIENT_SECRET',
] as const;

const OUTLOOK_OAUTH_ENV_VARS = [
  'DOCUVATE_OUTLOOK_OAUTH_CLIENT_ID',
  'DOCUVATE_OUTLOOK_OAUTH_CLIENT_SECRET',
] as const;

function mailOAuthEnvVarNames(
  pluginId: Extract<ConnectorPluginId, 'gmail' | 'outlook'>
): readonly string[] {
  return pluginId === 'gmail' ? GMAIL_OAUTH_ENV_VARS : OUTLOOK_OAUTH_ENV_VARS;
}

export function mailOAuthMissingEnvVars(pluginId: MailOAuthProvider): string[] {
  if (appCredentials.has(pluginId)) return [];
  return mailOAuthEnvVarNames(pluginId).filter((name) => !env(name));
}

export function connectorOAuthRedirectUri(): string {
  const configured = env('DOCUVATE_CONNECTOR_OAUTH_REDIRECT_URI');
  if (configured) {
    return configured;
  }
  const apiPublic = env('DOCUVATE_API_PUBLIC_URL');
  if (apiPublic) {
    return `${apiPublic.replace(/\/$/, '')}/v1/connectors/oauth/callback`;
  }
  return 'http://localhost:3001/v1/connectors/oauth/callback';
}

export function mailOAuthConfig(
  pluginId: Extract<ConnectorPluginId, 'gmail' | 'outlook'>
): MailOAuthProviderConfig | null {
  const credentials = credentialsFor(pluginId);
  if (!credentials) {
    return null;
  }
  const { clientId, clientSecret } = credentials;
  if (pluginId === 'gmail') {
    return {
      clientId,
      clientSecret,
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
      scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
      extraAuthorizeParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    };
  }
  return {
    clientId,
    clientSecret,
    authorizationEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenEndpoint: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    scopes: ['offline_access', 'Mail.Read'],
  };
}

export function mailOAuthConfigured(
  pluginId: Extract<ConnectorPluginId, 'gmail' | 'outlook'>
): boolean {
  return mailOAuthMissingEnvVars(pluginId).length === 0;
}

export function mailOAuthSetupStatus(pluginId: MailOAuthProvider): {
  configured: boolean;
  missingEnvVars: string[];
  source: 'app' | 'env' | null;
  redirectUri: string;
} {
  const missingEnvVars = mailOAuthMissingEnvVars(pluginId);
  return {
    configured: missingEnvVars.length === 0,
    missingEnvVars: [...missingEnvVars],
    source: mailOAuthSource(pluginId),
    redirectUri: connectorOAuthRedirectUri(),
  };
}
