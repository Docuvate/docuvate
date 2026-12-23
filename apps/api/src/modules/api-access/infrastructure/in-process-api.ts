// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { FastifyInstance, InjectOptions } from 'fastify';

import { inProcessHeader } from '../../../shared/infrastructure/auth/in-process-call.js';
import type { ApiCall, ApiCaller, ApiResult } from '../application/mcp-tools.js';

const API_PREFIX = '/v1';

/**
 * Calls the Docuvate REST API in-process with the caller's own credentials, so every MCP tool
 * goes through the same authentication, authorization, validation and tenant scoping as a
 * normal request. Nothing leaves the process.
 */
@Injectable()
export class InProcessApi {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  callerFor(authorization: string, requestId?: string): ApiCaller {
    return async (call: ApiCall): Promise<ApiResult> => {
      const fastify = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
      const headers: Record<string, string> = { authorization, ...inProcessHeader() };
      if (requestId) headers['x-request-id'] = requestId;
      const options: InjectOptions = {
        method: call.method,
        url: API_PREFIX + call.path,
        headers,
      };
      if (call.multipart) {
        const boundary = `docuvate-mcp-${Date.now().toString(36)}`;
        const { filename, contentType, data } = call.multipart;
        const safeName = filename.replace(/["\r\n]/g, '_');
        options.payload = Buffer.concat([
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeName}"\r\n` +
              `Content-Type: ${contentType}\r\n\r\n`
          ),
          data,
          Buffer.from(`\r\n--${boundary}--\r\n`),
        ]);
        headers['content-type'] = `multipart/form-data; boundary=${boundary}`;
      } else if (call.body !== undefined) {
        options.payload = JSON.stringify(call.body);
        headers['content-type'] = 'application/json';
      }
      const res = await fastify.inject(options);
      let body: unknown = null;
      if (res.body) {
        try {
          body = JSON.parse(res.body);
        } catch {
          body = res.body;
        }
      }
      return { status: res.statusCode, body };
    };
  }
}
