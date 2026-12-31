// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import Fastify from 'fastify';

import { initializeAuth } from '../../../src/shared/infrastructure/auth/better-auth.config.js';
import { registerBetterAuthHttpRoutes } from '../../../src/shared/infrastructure/auth/register-better-auth-http-routes.js';
import { parseInjectJsonBody } from '../../helpers/fastify-inject.js';

export const AUTH_PASSWORD = 'ErikaGeheimnis12!';

/** The routes under /api/auth, called like a browser calls them. */
export async function authApp() {
  const app = Fastify();
  registerBetterAuthHttpRoutes(app, await initializeAuth());
  await app.ready();
  const call = async (method: 'GET' | 'POST', path: string, payload?: object, cookie?: string) => {
    const response = await app.inject({
      method,
      url: `/api/auth${path}`,
      headers: {
        origin: 'http://localhost:5173',
        ...(payload ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
      },
      payload,
    });
    return {
      status: response.statusCode,
      body: (parseInjectJsonBody(response) ?? {}),
      cookie: response.cookies.map((c) => `${c.name}=${encodeURIComponent(c.value)}`).join('; '),
    };
  };
  return {
    get: (path: string, cookie?: string) => call('GET', path, undefined, cookie),
    post: (path: string, payload: object, cookie?: string) => call('POST', path, payload, cookie),
    close: () => app.close(),
  };
}
