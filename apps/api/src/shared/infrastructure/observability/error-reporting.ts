// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import * as Sentry from '@sentry/node';

/**
 * Optional error reporting to a Sentry-compatible server (GlitchTip). Off unless SENTRY_DSN is set.
 * Events carry the stack, route and request id only: no bodies, cookies, headers, user names or emails,
 * because requests can contain document content.
 */
let enabled = false;

export function initErrorReporting(service: string): void {
  const dsn = process.env['SENTRY_DSN']?.trim();
  if (!dsn || enabled) return;
  Sentry.init({
    dsn,
    environment: process.env['SENTRY_ENVIRONMENT'] ?? process.env['NODE_ENV'] ?? 'production',
    release: process.env['DOCUVATE_VERSION']?.trim() ? process.env['DOCUVATE_VERSION'] : undefined,
    serverName: service,
    sendDefaultPii: false,
    // Tracing stays with OpenTelemetry (@docuvate/otel); Sentry only collects errors.
    skipOpenTelemetrySetup: true,
    tracesSampleRate: 0,
    defaultIntegrations: false,
    integrations: [
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
    ],
    beforeSend(event) {
      if (event.request) {
        event.request = { method: event.request.method, url: stripQuery(event.request.url) };
      }
      delete event.user;
      return event;
    },
  });
  enabled = true;
}

function stripQuery(url: string | undefined): string | undefined {
  return url?.split('?')[0];
}

export function reportServerError(
  error: unknown,
  context: { route?: string; method?: string; requestId?: string }
): void {
  if (!enabled) return;
  Sentry.withScope((scope) => {
    if (context.route) scope.setTag('route', context.route);
    if (context.method) scope.setTag('method', context.method);
    if (context.requestId) scope.setTag('request_id', context.requestId);
    scope.setTag('source', 'api');
    Sentry.captureException(error);
  });
}

interface ClientErrorReport {
  message: string;
  stack?: string;
  url?: string;
  release?: string;
}

/** Forwards an error that a browser reported; the event is grouped by message and top frame. */
export function reportClientError(report: ClientErrorReport): void {
  if (!enabled) return;
  Sentry.withScope((scope) => {
    scope.setTag('source', 'web');
    if (report.release) scope.setTag('web_release', report.release);
    if (report.url) scope.setTag('page', stripQuery(report.url) ?? '');
    const error = new Error(report.message);
    error.name = 'WebError';
    if (report.stack) error.stack = `WebError: ${report.message}\n${report.stack}`;
    Sentry.captureException(error);
  });
}
