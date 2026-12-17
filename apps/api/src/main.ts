// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { initOtel } from '@docuvate/otel';
initOtel({ serviceName: process.env['OTEL_SERVICE_NAME'] ?? 'docuvate-api' });
import { initErrorReporting } from './shared/infrastructure/observability/error-reporting.js';
initErrorReporting('docuvate-api');

import './shared/infrastructure/http/fastify-raw-body.augmentation.js';

import compress from '@fastify/compress';
import multipart from '@fastify/multipart';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseMigrationReadinessService } from './modules/health/database-migration-readiness.service.js';
import { assertRuntimeSecrets } from './shared/infrastructure/crypto/runtime-secrets.js';
import { PG_POOL } from './shared/infrastructure/database/tokens.js';
import {
  createRateLimitValkey,
  registerRateLimit,
  trustProxySetting,
  valkeyRateLimitStore,
} from './shared/infrastructure/http/rate-limit.js';
import { resolveRequestId } from './shared/infrastructure/http/request-id.js';
import { serializeRequestForLog } from './shared/infrastructure/http/request-log.js';
import {
  recordHttpRequest,
  registerPoolMetrics,
  startMetricsServer,
} from './shared/infrastructure/observability/metrics.js';
import { API_VERSION_PREFIX } from './shared/presentation/api-version.js';
import { ProblemDetailsExceptionFilter } from './shared/presentation/problem-exception.filter.js';
import { requestValidationExceptionFactory } from './shared/presentation/request-validation.exception.js';

async function bootstrap(): Promise<void> {
  const { isOpenApiHeadlessMode } =
    await import('./shared/infrastructure/database/typeorm-options.js');
  if (isOpenApiHeadlessMode()) {
    console.error(
      'Refusing to start HTTP server: DOCUVATE_OPENAPI_HEADLESS=1 is only for scripts/export-openapi.mts'
    );
    process.exit(1);
  }
  assertRuntimeSecrets();

  const { AppModule } = await import('./app.module.js');
  const { isPublicFormPath, parsePublicFormOrigins } =
    await import('./shared/infrastructure/http/public-form-cors.js');
  const { initializeAuth } = await import('./shared/infrastructure/auth/better-auth.config.js');
  const { registerBetterAuthHttpRoutes } =
    await import('./shared/infrastructure/auth/register-better-auth-http-routes.js');
  const auth = await initializeAuth();

  const adapter = new FastifyAdapter({
    // Request logs keep the path only: query strings can hold OAuth codes, state or tokens.
    logger: { serializers: { req: serializeRequestForLog } },
    genReqId: (req: { headers: import('node:http').IncomingHttpHeaders }) =>
      resolveRequestId(req.headers),
    requestIdHeader: 'x-request-id',
    // Behind a reverse proxy, the client address comes from X-Forwarded-For (rate limits, logs).
    trustProxy: trustProxySetting(),
  });
  const fastifyPre = adapter.getInstance();
  registerRateLimit(fastifyPre, valkeyRateLimitStore(createRateLimitValkey()));
  fastifyPre.addHook('onResponse', (req, reply, done) => {
    recordHttpRequest(req.method, req.routeOptions.url, reply.statusCode, reply.elapsedTime / 1000);
    done();
  });
  fastifyPre.addContentTypeParser('application/json', { parseAs: 'buffer' }, (req, body, done) => {
    if (Buffer.isBuffer(body)) {
      req.rawBody = body;
      try {
        const json: unknown = JSON.parse(body.toString('utf8'));
        done(null, json);
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        done(error, undefined);
      }
      return;
    }
    done(new Error('Expected JSON body buffer'), undefined);
  });

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    bodyParser: false,
  });

  await app.register(compress, {
    global: true,
    encodings: ['br', 'gzip', 'deflate'],
  });

  await app.register(multipart, {
    limits: { fileSize: 25 * 1024 * 1024 },
  });

  const fastify = app.getHttpAdapter().getInstance();
  registerBetterAuthHttpRoutes(fastify, auth);

  app.setGlobalPrefix(API_VERSION_PREFIX, {
    exclude: [
      { path: 'health', method: RequestMethod.ALL },
      { path: 'health/ready', method: RequestMethod.ALL },
    ],
  });

  const webOrigin = process.env['WEB_ORIGIN'] ?? 'http://localhost:5173';
  const publicFormOrigins = parsePublicFormOrigins(process.env['DOCUVATE_PUBLIC_FORM_ORIGINS']);
  app.enableCors({
    delegator: (req, callback) => {
      // Public forms (for example the waitlist on the marketing site) may be posted from listed
      // origins, without cookies. Everything else only answers the web app's origin.
      const origin = req.headers.origin;
      if (isPublicFormPath(req.url) && origin && publicFormOrigins.has(origin)) {
        callback(null, { origin, credentials: false, methods: ['GET', 'POST', 'OPTIONS'] });
        return;
      }
      callback(null, {
        origin: webOrigin,
        credentials: true,
        // @fastify/cors defaults to GET,HEAD,POST; the web app also sends PATCH/PUT/DELETE
        // cross-origin in dev (VITE_API_URL=http://localhost:3001).
        methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      });
    },
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: requestValidationExceptionFactory,
    })
  );

  app.useGlobalFilters(new ProblemDetailsExceptionFilter());

  await app.init();

  const migrationReadiness = app.get(DatabaseMigrationReadinessService);
  const pendingMigrations = await migrationReadiness.listPendingMigrationNames();
  migrationReadiness.logPendingMigrationsAtStartup(pendingMigrations);

  const { buildOpenApiDocument } = await import('./openapi/build-openapi-document.js');
  const { OpenapiDocumentService } = await import('./openapi/openapi-document.service.js');
  app.get(OpenapiDocumentService).setDocument(buildOpenApiDocument(app));

  // Prometheus metrics on their own port, never routed through the public ingress.
  const metricsPort = process.env['METRICS_PORT'] ?? '9464';
  if (metricsPort !== 'off') {
    registerPoolMetrics(app.get(PG_POOL));
    startMetricsServer(Number(metricsPort));
  }

  const port = Number(process.env['PORT'] ?? 3001);
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
