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
    agent: null,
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
          results: [{ id: DOC, title: 'Rechnung', link: `https://app.example/doc/${DOC}` }],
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

  describe('for an agent', () => {
    const HIDDEN = '9a2f6d1e-3b7c-4e58-8f21-7c0d5e4b3a99';
    const submit = vi.fn(() => Promise.resolve('review'));
    const agent = (rights: 'read' | 'suggest' | 'act', answer?: (call: ApiCall) => ApiResult) => ({
      ...ctx(rights === 'act', answer ?? (() => ({ status: 200, body: {} }))),
      agent: {
        rights,
        visible: (ids: readonly string[]) => Promise.resolve(new Set(ids.filter((x) => x === DOC))),
        openOrders: () => Promise.resolve([]),
        submit,
      },
    });
    const call = (name: string, args: unknown, c: McpCallerContext) =>
      handleMcpPayload(rpc('tools/call', { name, arguments: args }), c);

    it('offers orders, and changes only with the right to act', async () => {
      const suggest = JSON.stringify(await handleMcpPayload(rpc('tools/list'), agent('suggest')));
      const act = JSON.stringify(await handleMcpPayload(rpc('tools/list'), agent('act')));
      expect(suggest).toContain('list_orders');
      expect(suggest).not.toContain('add_label');
      expect(act).toContain('move_document');
      // Confirming a value is a human decision, whatever the agent may do.
      expect(act).not.toContain('confirm_field');
      const person = JSON.stringify(
        await handleMcpPayload(
          rpc('tools/list'),
          ctx(true, () => ({ status: 200, body: {} }))
        )
      );
      expect(person).not.toContain('list_orders');
      const refused = await call(
        'add_label',
        { documentId: DOC, labelId: LABEL },
        agent('suggest')
      );
      expect(refused).toMatchObject({ result: { isError: true } });
    });

    it('never shows or changes documents outside its access', async () => {
      const c = agent('act', () => ({
        status: 200,
        body: {
          total: 2,
          items: [
            { id: DOC, title: 'Sichtbar' },
            { id: HIDDEN, title: 'Geheim' },
          ],
        },
      }));
      const listed = JSON.stringify(await call('list_documents', {}, c));
      expect(listed).toContain('Sichtbar');
      expect(listed).not.toContain('Geheim');
      expect(listed).not.toContain('total');
      for (const [name, args] of [
        ['get_document', { documentId: HIDDEN }],
        ['add_label', { documentId: HIDDEN, labelId: LABEL }],
        ['move_document', { documentId: HIDDEN, folderId: null }],
      ] as const) {
        const before = vi.mocked(c.api).mock.calls.length;
        expect(await call(name, args, c)).toMatchObject({ result: { isError: true } });
        expect(vi.mocked(c.api).mock.calls.length).toBe(before);
      }
    });

    it('reports a result', async () => {
      await call('submit_result', { orderId: DOC, result: 'Fertig' }, agent('suggest'));
      expect(submit).toHaveBeenCalledWith(DOC, 'Fertig', false);
    });
  });
});
