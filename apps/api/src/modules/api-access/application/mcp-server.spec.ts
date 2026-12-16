// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it, vi } from 'vitest';

import { handleMcpPayload, type McpCallerContext } from './mcp-server.js';
import type { ApiCall, ApiResult } from './mcp-tools.js';

const DOC = '6f1c9a52-6a43-4c1e-9a8e-2b1f4d7e0c11';
const LABEL = '0c4f8d2e-6b1a-4f7e-8d3c-5a9b1e2f3d44';

function ctx(canWrite: boolean, answer: (call: ApiCall) => ApiResult): McpCallerContext {
  return {
    api: vi.fn((call: ApiCall) => Promise.resolve(answer(call))),
    webOrigin: 'https://app.example',
    canWrite,
    serverVersion: 'test',
  };
}

const rpc = (method: string, params?: unknown, id = 1) => ({
  jsonrpc: '2.0',
  id,
  method,
  ...(params === undefined ? {} : { params }),
});

const notify = (method: string) => ({ jsonrpc: '2.0', method });

describe('MCP server', () => {
  it('negotiates the protocol version and announces tools', async () => {
    const res = await handleMcpPayload(
      rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {} }),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toMatchObject({
      id: 1,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: 'docuvate' },
      },
    });
  });

  it('answers the latest version for an unknown one', async () => {
    const res = await handleMcpPayload(
      rpc('initialize', { protocolVersion: '1999-01-01' }),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toMatchObject({ result: { protocolVersion: '2025-06-18' } });
  });

  it('accepts notifications without an answer', async () => {
    const res = await handleMcpPayload(
      notify('notifications/initialized'),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toBeNull();
  });

  it('hides write tools from read tokens', async () => {
    const read = await handleMcpPayload(
      rpc('tools/list'),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    const write = await handleMcpPayload(
      rpc('tools/list'),
      ctx(true, () => ({ status: 200, body: {} }))
    );
    const names = (r: unknown) =>
      JSON.stringify(r)
        .match(/"name":"([a-z_]+)"/g)
        ?.map((m) => m.slice(8, -1)) ?? [];
    expect(names(read)).toContain('search_documents');
    expect(names(read)).not.toContain('upload_document');
    expect(names(write)).toContain('upload_document');
    expect(JSON.stringify(read)).toContain('"inputSchema"');
  });

  it('maps search hits to compact results with links', async () => {
    const context = ctx(false, () => ({
      status: 200,
      body: {
        groups: [
          {
            type: 'document',
            items: [
              {
                id: DOC,
                title: 'Rechnung',
                snippet: '… 21,42 € …',
                labelNames: ['Rechnung'],
                folderPath: null,
                documentDate: '2026-12-10',
              },
            ],
          },
        ],
      },
    }));
    const res = await handleMcpPayload(
      rpc('tools/call', { name: 'search_documents', arguments: { query: 'rechnung' } }),
      context
    );
    expect(context.api).toHaveBeenCalledWith({
      method: 'GET',
      path: '/search?q=rechnung&types=document&limit=10',
    });
    expect(res).toMatchObject({
      result: {
        isError: false,
        structuredContent: {
          results: [{ id: DOC, title: 'Rechnung', link: `https://app.example/#doc/${DOC}` }],
        },
      },
    });
  });

  it('refuses write tools for read tokens without calling the API', async () => {
    const context = ctx(false, () => ({ status: 200, body: {} }));
    const res = await handleMcpPayload(
      rpc('tools/call', { name: 'add_label', arguments: { documentId: DOC, labelId: LABEL } }),
      context
    );
    expect(res).toMatchObject({ result: { isError: true } });
    expect(context.api).not.toHaveBeenCalled();
  });

  it('reports invalid arguments as a tool error', async () => {
    const res = await handleMcpPayload(
      rpc('tools/call', { name: 'get_document', arguments: { documentId: 'nope' } }),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toMatchObject({ result: { isError: true } });
  });

  it('turns API refusals into readable tool errors', async () => {
    const res = await handleMcpPayload(
      rpc('tools/call', { name: 'get_document', arguments: { documentId: DOC } }),
      ctx(false, () => ({ status: 404, body: { title: 'Not Found' } }))
    );
    expect(res).toMatchObject({
      result: {
        isError: true,
        content: [{ type: 'text', text: 'Not found, or not visible to this account.' }],
      },
    });
  });

  it('answers unknown methods with a JSON-RPC error', async () => {
    const res = await handleMcpPayload(
      rpc('resources/list'),
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toMatchObject({ error: { code: -32601 } });
  });

  it('handles batches', async () => {
    const res = await handleMcpPayload(
      [rpc('ping', undefined, 1), notify('notifications/initialized'), rpc('ping', undefined, 2)],
      ctx(false, () => ({ status: 200, body: {} }))
    );
    expect(res).toEqual([
      { jsonrpc: '2.0', id: 1, result: {} },
      { jsonrpc: '2.0', id: 2, result: {} },
    ]);
  });
});
