// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  ERROR_CODES,
  errorCodeI18nKey,
  PROBLEM_DETAILS_MEDIA_TYPE,
  PROBLEM_TYPE_ABOUT_BLANK,
  type ProblemDetails,
} from '@docuvate/contracts';
import proxyAddr from '@fastify/proxy-addr';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import IORedis from 'ioredis';


/**
 * Application-level request budget per client address, shared by all API replicas through Valkey
 * (fixed one-minute windows). A second, smaller budget applies to document uploads, which start
 * OCR and ML work. Health checks are exempt. When Valkey is unreachable the limiter lets requests
 * through: availability wins over throttling. See docs/threat-model.md (G8).
 *
 * DOCUVATE_RATE_LIMIT_PER_MINUTE (default 1800, 0 disables) and
 * DOCUVATE_UPLOAD_RATE_LIMIT_PER_MINUTE (default 120, 0 disables).
 * The client address is the one Fastify resolves; set DOCUVATE_TRUST_PROXY behind a reverse proxy.
 */
interface RateLimitBudget {
  name: string;
  limit: number;
  matches: (method: string, path: string) => boolean;
}

export interface RateLimitStore {
  /** Increments the counter for `key` in the current window and returns the new count. */
  hit(key: string, windowSeconds: number): Promise<number>;
}

const WINDOW_SECONDS = 60;

function readLimit(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function pathOf(url: string): string {
  const cut = url.indexOf('?');
  return cut === -1 ? url : url.slice(0, cut);
}

const EXEMPT = /^\/(v1\/)?health(\/|$)/;
const UPLOAD = /^\/v1\/documents\/?$/;

export function rateLimitBudgets(env: NodeJS.ProcessEnv = process.env): RateLimitBudget[] {
  const budgets: RateLimitBudget[] = [];
  const general = readLimit(env, 'DOCUVATE_RATE_LIMIT_PER_MINUTE', 1800);
  if (general > 0) budgets.push({ name: 'all', limit: general, matches: () => true });
  const uploads = readLimit(env, 'DOCUVATE_UPLOAD_RATE_LIMIT_PER_MINUTE', 120);
  if (uploads > 0) {
    budgets.push({
      name: 'upload',
      limit: uploads,
      matches: (method, path) => method === 'POST' && UPLOAD.test(path),
    });
  }
  return budgets;
}

/**
 * Own connection that fails fast: no offline queue and one retry, so an unreachable Valkey makes
 * the limiter let requests through instead of holding them.
 */
export function createRateLimitValkey(url = process.env['VALKEY_URL'] ?? 'redis://localhost:6379') {
  const redis = new IORedis(url, {
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 2_000,
    commandTimeout: 500,
    retryStrategy: (times) => Math.min(times * 500, 5_000),
  });
  redis.on('error', () => {
    // Connection problems are expected while Valkey restarts; requests are not throttled then.
  });
  return redis;
}

export function valkeyRateLimitStore(redis: IORedis): RateLimitStore {
  return {
    async hit(key, windowSeconds) {
      const window = Math.floor(Date.now() / 1000 / windowSeconds);
      const fullKey = `docuvate:ratelimit:${key}:${String(window)}`;
      const results = await redis.multi().incr(fullKey).expire(fullKey, windowSeconds + 5).exec();
      const count = results?.[0]?.[1];
      return typeof count === 'number' ? count : 0;
    },
  };
}

/** Returns the budget that is exceeded, or null. Store failures never block a request. */
export async function exceededBudget(
  store: RateLimitStore,
  budgets: RateLimitBudget[],
  client: string,
  method: string,
  url: string
): Promise<RateLimitBudget | null> {
  const path = pathOf(url);
  if (EXEMPT.test(path)) return null;
  for (const budget of budgets) {
    if (!budget.matches(method, path)) continue;
    let count: number;
    try {
      count = await store.hit(`${budget.name}:${client}`, WINDOW_SECONDS);
    } catch {
      return null;
    }
    if (count > budget.limit) return budget;
  }
  return null;
}

export function registerRateLimit(
  fastify: FastifyInstance,
  store: RateLimitStore,
  budgets: RateLimitBudget[] = rateLimitBudgets()
): void {
  if (!budgets.length) return;
  fastify.addHook('onRequest', async (req: FastifyRequest, reply) => {
    const exceeded = await exceededBudget(store, budgets, req.ip, req.method, req.url);
    if (!exceeded) return;
    const secondsLeft = WINDOW_SECONDS - (Math.floor(Date.now() / 1000) % WINDOW_SECONDS);
    // Same shape as ProblemDetailsExceptionFilter; this hook runs before Nest's filters.
    const problem: ProblemDetails = {
      type: PROBLEM_TYPE_ABOUT_BLANK,
      title: 'Too Many Requests',
      status: 429,
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      detail: errorCodeI18nKey(ERROR_CODES.RATE_LIMIT_EXCEEDED),
      requestId: req.id,
    };
    await reply
      .code(429)
      .header('Retry-After', String(secondsLeft))
      .type(PROBLEM_DETAILS_MEDIA_TYPE)
      .send(problem);
  });
}

/** Addresses a reverse proxy on the same host, container or cluster network connects from. */
const PROXY_NETWORKS = proxyAddr.compile(['loopback', 'linklocal', 'uniquelocal']);

/**
 * Fastify `trustProxy` from DOCUVATE_TRUST_PROXY: a hop count, `true`, or a list of addresses/CIDRs.
 * A hop count only applies when the connecting proxy is on a private network; list the address of a
 * proxy that connects from a public one.
 */
export function trustProxySetting(
  env: NodeJS.ProcessEnv = process.env
): boolean | string[] | ((address: string, hop: number) => boolean) {
  const raw = env['DOCUVATE_TRUST_PROXY']?.trim();
  if (!raw || raw === 'false' || raw === '0') return false;
  if (raw === 'true') return true;
  if (/^\d+$/.test(raw)) {
    const hops = Number.parseInt(raw, 10);
    return (address, hop) => hop < hops && (hop > 0 || PROXY_NETWORKS(address, hop));
  }
  return raw
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}
