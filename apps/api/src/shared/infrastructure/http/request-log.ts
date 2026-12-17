// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

interface LoggableRequest {
  method?: string;
  url?: string;
  hostname?: string;
  ip?: string;
  id?: string | number;
}

/** Path without query string or fragment. */
export function pathForLog(url: string | undefined): string {
  if (!url) return '';
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** Fastify request serializer: method, path, host and client address; never query strings or headers. */
export function serializeRequestForLog(req: LoggableRequest): Record<string, unknown> {
  return {
    method: req.method,
    url: pathForLog(req.url),
    hostname: req.hostname,
    remoteAddress: req.ip,
  };
}
