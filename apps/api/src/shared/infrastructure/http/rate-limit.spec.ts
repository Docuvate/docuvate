// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';

import {
  exceededBudget,
  rateLimitBudgets,
  type RateLimitStore,
  registerRateLimit,
  trustProxySetting,
} from './rate-limit.js';

function memoryStore(): RateLimitStore {
  const counts = new Map<string, number>();
  return {
    hit(key) {
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return Promise.resolve(next);
    },
  };
}

describe('rate limit', () => {
  it('reads budgets from the environment, 0 disables', () => {
    expect(rateLimitBudgets({}).map((b) => [b.name, b.limit])).toEqual([
      ['all', 1800],
      ['upload', 120],
    ]);
    expect(rateLimitBudgets({ DOCUVATE_RATE_LIMIT_PER_MINUTE: '0' }).map((b) => b.name)).toEqual([
      'upload',
    ]);
  });

  it('limits uploads separately and exempts health checks', async () => {
    const store = memoryStore();
    const budgets = rateLimitBudgets({ DOCUVATE_UPLOAD_RATE_LIMIT_PER_MINUTE: '2' });
    const upload = () => exceededBudget(store, budgets, 'c1', 'POST', '/v1/documents');
    expect(await upload()).toBeNull();
    expect(await upload()).toBeNull();
    expect((await upload())?.name).toBe('upload');
    expect(await exceededBudget(store, budgets, 'c2', 'POST', '/v1/documents')).toBeNull();
    expect(await exceededBudget(store, budgets, 'c1', 'GET', '/v1/documents?x=1')).toBeNull();
    for (let i = 0; i < 5000; i++) {
      expect(await exceededBudget(store, budgets, 'c3', 'GET', '/health/ready')).toBeNull();
    }
  });

  it('lets requests through when the store fails', async () => {
    const failing: RateLimitStore = { hit: () => Promise.reject(new Error('down')) };
    expect(await exceededBudget(failing, rateLimitBudgets({}), 'c', 'GET', '/v1/x')).toBeNull();
  });

  it('answers 429 with Retry-After and a problem body', async () => {
    const app = Fastify();
    registerRateLimit(app, memoryStore(), [{ name: 'all', limit: 1, matches: () => true }]);
    app.get('/v1/x', () => ({ ok: true }));
    expect((await app.inject({ url: '/v1/x' })).statusCode).toBe(200);
    const limited = await app.inject({ url: '/v1/x' });
    expect(limited.statusCode).toBe(429);
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect(limited.json()).toMatchObject({ status: 429, code: 'RATE_LIMIT_EXCEEDED' });
    await app.close();
  });

  it('parses DOCUVATE_TRUST_PROXY', () => {
    expect(trustProxySetting({})).toBe(false);
    expect(trustProxySetting({ DOCUVATE_TRUST_PROXY: 'true' })).toBe(true);
    expect(trustProxySetting({ DOCUVATE_TRUST_PROXY: '10.0.0.0/8, 127.0.0.1' })).toEqual([
      '10.0.0.0/8',
      '127.0.0.1',
    ]);
  });

  it('resolves the client behind a counted number of private proxies', async () => {
    const clientFor = async (hops: string, remoteAddress: string): Promise<string> => {
      const app = Fastify({ trustProxy: trustProxySetting({ DOCUVATE_TRUST_PROXY: hops }) });
      app.get('/ip', (req) => ({ ip: req.ip }));
      const res = await app.inject({
        url: '/ip',
        remoteAddress,
        headers: { 'x-forwarded-for': '198.51.100.9, 203.0.113.7' },
      });
      await app.close();
      return res.json<{ ip: string }>().ip;
    };
    expect(await clientFor('1', '10.42.0.5')).toBe('203.0.113.7');
    expect(await clientFor('1', '::ffff:10.42.0.5')).toBe('203.0.113.7');
    expect(await clientFor('2', '10.42.0.5')).toBe('198.51.100.9');
    expect(await clientFor('1', '192.0.2.1')).toBe('192.0.2.1');
  });
});
