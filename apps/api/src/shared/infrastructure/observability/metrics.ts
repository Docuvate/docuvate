// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createServer, type Server } from 'node:http';

import type pg from 'pg';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from 'prom-client';

/**
 * Prometheus metrics on a separate port (METRICS_PORT, default 9464), so they never pass through the
 * public ingress. Labels carry route templates and status codes only, never ids or user data.
 */
export const metricsRegistry = new Registry();
collectDefaultMetrics({ register: metricsRegistry, prefix: 'docuvate_api_' });

const httpDuration = new Histogram({
  name: 'docuvate_api_http_request_duration_seconds',
  help: 'HTTP request duration by route template, method and status class.',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [metricsRegistry],
});

const serverErrors = new Counter({
  name: 'docuvate_api_server_errors_total',
  help: 'Responses with status 5xx, by route template.',
  labelNames: ['route'] as const,
  registers: [metricsRegistry],
});

export const clientErrors = new Counter({
  name: 'docuvate_web_client_errors_total',
  help: 'Errors reported by the web app (uncaught exceptions in browsers).',
  registers: [metricsRegistry],
});

/** Seconds since the metrics endpoint was last scraped; the monitoring heartbeat reads it. */
let lastScrapeAt: number | null = null;

export function secondsSinceLastScrape(now = Date.now()): number | null {
  return lastScrapeAt === null ? null : Math.round((now - lastScrapeAt) / 1000);
}

const STATUS_CLASSES = ['1xx', '2xx', '3xx', '4xx', '5xx'] as const;

export function recordHttpRequest(
  method: string,
  route: string | undefined,
  status: number,
  seconds: number
): void {
  const statusClass = STATUS_CLASSES[Math.floor(status / 100) - 1] ?? 'other';
  // Unmatched routes (404 probes) collapse into one label so scanners cannot blow up cardinality.
  const routeLabel = route && route.length <= 120 ? route : 'unmatched';
  httpDuration.observe({ method, route: routeLabel, status: statusClass }, seconds);
  if (status >= 500) serverErrors.inc({ route: routeLabel });
}

export function registerPoolMetrics(pool: pg.Pool): void {
  new Gauge({
    name: 'docuvate_api_db_pool_connections',
    help: 'PostgreSQL pool connections by state.',
    labelNames: ['state'] as const,
    registers: [metricsRegistry],
    collect() {
      this.set({ state: 'total' }, pool.totalCount);
      this.set({ state: 'idle' }, pool.idleCount);
      this.set({ state: 'waiting' }, pool.waitingCount);
    },
  });
}

export function startMetricsServer(port: number): Server {
  const server = createServer((req, res) => {
    if (req.url !== '/metrics') {
      res.writeHead(404).end();
      return;
    }
    metricsRegistry
      .metrics()
      .then((body) => {
        lastScrapeAt = Date.now();
        res.writeHead(200, { 'content-type': metricsRegistry.contentType }).end(body);
      })
      .catch(() => res.writeHead(500).end());
  });
  server.listen(port, '0.0.0.0');
  return server;
}
