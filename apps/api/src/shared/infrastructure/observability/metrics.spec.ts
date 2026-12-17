// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- minimal doubles for the reply and server address */
import type { AddressInfo } from 'node:net';

import { afterAll, describe, expect, it, vi } from 'vitest';

import { HealthController } from '../../../modules/health/health.controller.js';
import {
  metricsRegistry,
  recordHttpRequest,
  secondsSinceLastScrape,
  startMetricsServer,
} from './metrics.js';

describe('metrics and monitoring heartbeat', () => {
  const server = startMetricsServer(0);
  const url = () => `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  afterAll(() => {
    server.close();
    vi.unstubAllEnvs();
  });
  const controller = new HealthController({} as never, {} as never);
  const reply = () => {
    const r = { code: 200, status: (c: number) => ((r.code = c), r) };
    return r;
  };

  it('is disabled without MONITORING_HEARTBEAT_MAX_AGE_SECONDS', () => {
    expect(() => controller.monitoring(reply() as never)).toThrow();
  });

  it('reports stale before the first scrape and ok afterwards', async () => {
    vi.stubEnv('MONITORING_HEARTBEAT_MAX_AGE_SECONDS', '300');
    const before = reply();
    expect(controller.monitoring(before as never).status).toBe('stale');
    expect(before.code).toBe(503);

    recordHttpRequest('GET', '/v1/documents/:id', 200, 0.12);
    recordHttpRequest('GET', undefined, 404, 0.01);
    recordHttpRequest('POST', '/v1/documents', 503, 1.5);
    const res = await fetch(`${url()}/metrics`);
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(body).toContain(
      'docuvate_api_http_request_duration_seconds_count{method="GET",route="/v1/documents/:id",status="2xx"} 1'
    );
    expect(body).toContain('route="unmatched"');
    expect(body).toContain('docuvate_api_server_errors_total{route="/v1/documents"} 1');
    expect(secondsSinceLastScrape()).toBe(0);

    const after = reply();
    expect(controller.monitoring(after as never)).toEqual({
      status: 'ok',
      lastScrapeSecondsAgo: 0,
    });
    expect(after.code).toBe(200);
    expect((await fetch(`${url()}/other`)).status).toBe(404);
    expect(metricsRegistry.getSingleMetric('docuvate_api_process_cpu_seconds_total')).toBeTruthy();
  });
});
