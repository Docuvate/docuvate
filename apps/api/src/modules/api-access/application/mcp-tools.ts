// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AGENT_LIMITS, type AgentJobDto, type AgentRights } from '@docuvate/contracts';
import { z } from 'zod';

import { DomainError } from '../../../shared/domain/errors.js';

/**
 * Docuvate's MCP tools. Each tool is a thin, documented wrapper around one or two REST calls;
 * the REST API stays the only place that reads or changes data.
 */

export interface ApiCall {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  body?: unknown;
  multipart?: { filename: string; contentType: string; data: Buffer };
}

export interface ApiResult {
  status: number;
  body: unknown;
}

export type ApiCaller = (call: ApiCall) => Promise<ApiResult>;

/** An agent calls with its own key: what it may see and how it reports back. */
export interface AgentToolAccess {
  rights: AgentRights;
  visible: (documentIds: readonly string[]) => Promise<Set<string>>;
  openOrders: () => Promise<AgentJobDto[]>;
  submit: (orderId: string, result: string, failed: boolean) => Promise<string>;
}

export interface ToolContext {
  api: ApiCaller;
  /** Null for a person's own key, which sees everything the person sees. */
  agent: AgentToolAccess | null;
  /** Base URL of the web app, for links back to documents (no trailing slash). */
  webOrigin: string;
}

export interface McpToolDefinition {
  name: string;
  title: string;
  description: string;
  /** Write tools need a write token. */
  write: boolean;
  /**
   * Agents only see tools that name the right they need; `only` hides a tool from everyone else.
   */
  agent?: { needs: 'read' | 'act'; only?: boolean };
  input: z.ZodType;
  run: (args: unknown, ctx: ToolContext) => Promise<unknown>;
}

/** A refused or failed API call, reported to the model as a tool error. */
export class ToolCallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolCallError';
  }
}

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function describeFailure(res: ApiResult): string {
  const problem = record(res.body);
  const detail = str(problem.detail) ?? str(problem.title) ?? '';
  switch (res.status) {
    case 401:
      return 'The access token is invalid, expired or revoked.';
    case 403:
      return `Not allowed${detail ? ` (${detail})` : ''}. Read tokens cannot change data.`;
    case 404:
      return 'Not found, or not visible to this account.';
    default:
      return `Docuvate API answered ${String(res.status)}${detail ? `: ${detail}` : ''}.`;
  }
}

async function call(ctx: ToolContext, req: ApiCall): Promise<unknown> {
  const res = await ctx.api(req);
  if (res.status >= 400) {
    throw new ToolCallError(describeFailure(res));
  }
  return res.body;
}

const id = z.uuid();

/** Refuses a document outside the agent's access as if it did not exist. */
async function assertVisible(ctx: ToolContext, documentId: string): Promise<void> {
  if (ctx.agent && !(await ctx.agent.visible([documentId])).has(documentId)) {
    throw new ToolCallError('Not found, or not visible to this account.');
  }
}

/** Keeps the entries an agent may see. */
async function onlyVisible<T extends { id: string }>(ctx: ToolContext, items: T[]): Promise<T[]> {
  if (!ctx.agent) return items;
  const visible = await ctx.agent.visible(items.map((x) => x.id));
  return items.filter((x) => visible.has(x.id));
}

const docLink = (ctx: ToolContext, documentId: string) => `${ctx.webOrigin}/doc/${documentId}`;

function compactListItem(ctx: ToolContext, raw: unknown) {
  const d = record(raw);
  const documentId = str(d.id) ?? '';
  return {
    id: documentId,
    title: str(d.title),
    filename: str(d.filename),
    status: str(d.status),
    documentDate: str(d.documentDate),
    labels: list(d.tags)
      .map((t) => str(record(t).name))
      .filter(Boolean),
    folder: str(record(d.folder).name),
    createdAt: str(d.createdAt),
    link: docLink(ctx, documentId),
  };
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  webp: 'image/webp',
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  eml: 'message/rfc822',
  xml: 'application/xml',
};

const searchInput = z.object({
  query: z.string().min(1).max(500).describe('Words, numbers or a phrase to look for.'),
  limit: z.number().int().min(1).max(25).default(10),
});

const listInput = z.object({
  query: z.string().max(500).optional().describe('Optional text filter.'),
  labelId: id.optional().describe('Only documents with this label (see list_labels).'),
  folderId: id.optional(),
  status: z.enum(['uploaded', 'processing', 'ready', 'failed']).optional(),
  documentDateFrom: z.iso.date().optional().describe('YYYY-MM-DD'),
  documentDateTo: z.iso.date().optional().describe('YYYY-MM-DD'),
  limit: z.number().int().min(1).max(100).default(25),
});

const getInput = z.object({
  documentId: id,
  includeText: z.boolean().default(true).describe('Include the recognized text.'),
  maxTextChars: z.number().int().min(200).max(50_000).default(8000),
});

const dataInput = z.object({
  schemaId: id.describe('See list_schemas.'),
  layer: z
    .enum(['current', 'published'])
    .default('published')
    .describe('published: immutable, reviewed revisions. current: latest values incl. unreviewed.'),
  limit: z.number().int().min(1).max(500).default(100),
});

const labelInput = z.object({ documentId: id, labelId: id });

const moveInput = z.object({
  documentId: id,
  folderId: id.nullable().describe('See list_folders; null takes it out of its folder.'),
});

const resultInput = z.object({
  orderId: id.describe('Id as returned by list_orders.'),
  result: z.string().min(1).max(AGENT_LIMITS.resultMax).describe('The finished text or answer.'),
  failed: z.boolean().default(false).describe('True when the order could not be carried out.'),
});

const confirmInput = z.object({
  documentId: id,
  fieldKey: z.string().min(1).max(200).describe('Field key as returned by get_document.'),
  value: z.string().max(2000).describe('The correct value; confirms it as reviewed by a person.'),
});

const uploadInput = z.object({
  filename: z.string().min(1).max(255).describe('File name including extension, e.g. invoice.pdf'),
  contentBase64: z.string().min(1).describe('File content, base64-encoded (max 20 MB).'),
  folderId: id.optional(),
});

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'search_documents',
    title: 'Search documents',
    description:
      'Full-text and semantic search over the user’s documents, including recognized field values. Returns matching documents with a snippet.',
    write: false,
    agent: { needs: 'read' },
    input: searchInput,
    run: async (args, ctx) => {
      const a = searchInput.parse(args);
      const qs = new URLSearchParams({ q: a.query, types: 'document', limit: String(a.limit) });
      const body = record(await call(ctx, { method: 'GET', path: `/search?${qs.toString()}` }));
      const hits = list(body.groups).flatMap((g) => list(record(g).items));
      const results = hits.map((raw) => {
        const h = record(raw);
        const documentId = str(h.id) ?? '';
        return {
          id: documentId,
          title: str(h.title),
          snippet: str(h.snippet),
          matchedField: str(h.matchedFieldLabel),
          labels: list(h.labelNames),
          folder: str(h.folderPath),
          documentDate: str(h.documentDate),
          link: docLink(ctx, documentId),
        };
      });
      return { results: await onlyVisible(ctx, results) };
    },
  },
  {
    name: 'list_documents',
    title: 'List documents',
    description:
      'Lists documents, newest first, optionally filtered by label, folder, status or document date.',
    write: false,
    agent: { needs: 'read' },
    input: listInput,
    run: async (args, ctx) => {
      const a = listInput.parse(args);
      const qs = new URLSearchParams({ limit: String(a.limit), sort: 'createdAt', order: 'desc' });
      if (a.query) qs.set('q', a.query);
      if (a.labelId) qs.set('tagId', a.labelId);
      if (a.folderId) qs.set('folderId', a.folderId);
      if (a.status) qs.set('status', a.status);
      if (a.documentDateFrom) qs.set('documentDateFrom', a.documentDateFrom);
      if (a.documentDateTo) qs.set('documentDateTo', a.documentDateTo);
      const body = record(await call(ctx, { method: 'GET', path: `/documents?${qs.toString()}` }));
      const documents = list(body.items).map((d) => compactListItem(ctx, d));
      // The total would tell an agent about documents outside its access.
      return {
        ...(ctx.agent ? {} : { total: num(body.total) }),
        hasMore: body.hasMore === true,
        documents: await onlyVisible(ctx, documents),
      };
    },
  },
  {
    name: 'get_document',
    title: 'Get a document',
    description:
      'Metadata, labels, extracted fields (with confidence and whether a person confirmed them) and the recognized text of one document.',
    write: false,
    agent: { needs: 'read' },
    input: getInput,
    run: async (args, ctx) => {
      const a = getInput.parse(args);
      await assertVisible(ctx, a.documentId);
      const d = record(await call(ctx, { method: 'GET', path: `/documents/${a.documentId}` }));
      const extraction = record(d.extraction);
      const text = str(extraction.text) ?? '';
      return {
        ...compactListItem(ctx, d),
        notes: str(d.notes),
        fields: list(extraction.fields).map((raw) => {
          const f = record(raw);
          return {
            key: str(f.key),
            value: str(f.value),
            confidence: num(f.confidence),
            confirmedByPerson: f.userConfirmed === true,
          };
        }),
        ...(a.includeText
          ? {
              text: text.slice(0, a.maxTextChars),
              textTruncated: text.length > a.maxTextChars,
            }
          : {}),
      };
    },
  },
  {
    name: 'list_labels',
    title: 'List labels',
    description: 'All labels of the account with their ids.',
    write: false,
    agent: { needs: 'read' },
    input: z.object({}),
    run: async (_args, ctx) => {
      const body = record(await call(ctx, { method: 'GET', path: '/tags' }));
      return {
        labels: list(body.items).map((raw) => {
          const t = record(raw);
          return { id: str(t.id), name: str(t.name), isInbox: t.isInbox === true };
        }),
      };
    },
  },
  {
    name: 'list_schemas',
    title: 'List extraction schemas',
    description:
      'Extraction schemas (e.g. invoice, contract) with their fields. Each active schema has a data view, see get_schema_data.',
    write: false,
    agent: { needs: 'read' },
    input: z.object({}),
    run: async (_args, ctx) => {
      const body = record(await call(ctx, { method: 'GET', path: '/extraction-schemas' }));
      return {
        schemas: list(body.items).map((raw) => {
          const s = record(raw);
          const active = list(s.versions).find(
            (v) => num(record(v).version) === num(s.activeVersion)
          );
          const definition = record(record(active).definition ?? s.draft);
          return {
            id: str(s.id),
            name: str(s.name),
            description: str(s.description),
            activeVersion: num(s.activeVersion),
            documentCount: num(s.documentCount),
            fields: list(definition.fields).map((rawField) => {
              const f = record(rawField);
              return {
                key: str(f.key),
                label: str(f.label),
                type: str(f.fieldType),
                required: f.required === true,
              };
            }),
          };
        }),
      };
    },
  },
  {
    name: 'get_schema_data',
    title: 'Get structured data for a schema',
    description:
      'The table of extracted values for all documents of a schema. Use layer "published" for reviewed, immutable data and "current" to include unreviewed values. Never add up amounts in different currencies.',
    write: false,
    agent: { needs: 'read' },
    input: dataInput,
    run: async (args, ctx) => {
      const a = dataInput.parse(args);
      const body = record(
        await call(ctx, {
          method: 'GET',
          path: `/extraction-schemas/${a.schemaId}/data?layer=${a.layer}`,
        })
      );
      const all = list(body.rows);
      const visible = ctx.agent
        ? await ctx.agent.visible(all.map((r) => str(record(r).documentId) ?? ''))
        : null;
      const rows = visible ? all.filter((r) => visible.has(str(record(r).documentId) ?? '')) : all;
      return {
        schema: str(body.schemaName),
        schemaVersion: num(body.schemaVersion),
        layer: a.layer,
        columns: list(body.columns),
        truncated: body.truncated === true || rows.length > a.limit,
        rows: rows.slice(0, a.limit).map((raw) => {
          const r = record(raw);
          const documentId = str(r.documentId) ?? '';
          return {
            documentId,
            title: str(r.title),
            publishedRevision: num(r.publishedRevision),
            values: Object.fromEntries(
              Object.entries(record(r.values)).map(([key, cell]) => {
                const c = record(cell);
                return [
                  key,
                  {
                    text: str(c.text),
                    number: num(c.numeric),
                    confirmed: c.confirmed === true,
                  },
                ];
              })
            ),
            link: docLink(ctx, documentId),
          };
        }),
      };
    },
  },
  {
    name: 'add_label',
    title: 'Add a label to a document',
    description: 'Adds a label to a document. A label can assign an extraction schema.',
    write: true,
    agent: { needs: 'act' },
    input: labelInput,
    run: async (args, ctx) => {
      const a = labelInput.parse(args);
      await assertVisible(ctx, a.documentId);
      await call(ctx, { method: 'POST', path: `/documents/${a.documentId}/tags/${a.labelId}` });
      return { ok: true };
    },
  },
  {
    name: 'remove_label',
    title: 'Remove a label from a document',
    description: 'Removes a label from a document.',
    write: true,
    agent: { needs: 'act' },
    input: labelInput,
    run: async (args, ctx) => {
      const a = labelInput.parse(args);
      await assertVisible(ctx, a.documentId);
      await call(ctx, { method: 'DELETE', path: `/documents/${a.documentId}/tags/${a.labelId}` });
      return { ok: true };
    },
  },
  {
    name: 'list_folders',
    title: 'List folders',
    description: 'All folders of the account with their ids and parents.',
    write: false,
    agent: { needs: 'read' },
    input: z.object({}),
    run: async (_args, ctx) => {
      const body = record(await call(ctx, { method: 'GET', path: '/folders' }));
      return {
        folders: list(body.items).map((raw) => {
          const f = record(raw);
          return { id: str(f.id), name: str(f.name), parentId: str(f.parentId) };
        }),
      };
    },
  },
  {
    name: 'move_document',
    title: 'Move a document to a folder',
    description: 'Files a document in a folder.',
    write: true,
    agent: { needs: 'act' },
    input: moveInput,
    run: async (args, ctx) => {
      const a = moveInput.parse(args);
      await assertVisible(ctx, a.documentId);
      await call(ctx, {
        method: 'POST',
        path: '/documents/move',
        body: { documentIds: [a.documentId], folderId: a.folderId },
      });
      return { ok: true };
    },
  },
  {
    name: 'list_orders',
    title: 'List open orders',
    description:
      'What this agent has been asked to do and has not finished yet. Work on the oldest first, then report with submit_result.',
    write: false,
    agent: { needs: 'read', only: true },
    input: z.object({}),
    run: async (_args, ctx) => ({
      orders: ((await ctx.agent?.openOrders()) ?? [])
        .map((j) => ({
          orderId: j.id,
          order: j.order,
          documentId: j.documentId,
          documentTitle: j.documentTitle,
          createdAt: j.createdAt,
        }))
        .reverse(),
    }),
  },
  {
    name: 'submit_result',
    title: 'Report the result of an order',
    description:
      'Finishes an order with its result. Unless the agent may act on its own, a person approves the result in Docuvate.',
    write: false,
    agent: { needs: 'read', only: true },
    input: resultInput,
    run: async (args, ctx) => {
      const a = resultInput.parse(args);
      if (!ctx.agent) throw new ToolCallError('Only agents have orders.');
      try {
        return { status: await ctx.agent.submit(a.orderId, a.result, a.failed) };
      } catch (err: unknown) {
        if (err instanceof DomainError) throw new ToolCallError(err.message);
        throw err;
      }
    },
  },
  {
    name: 'confirm_field',
    title: 'Confirm or correct a field value',
    description:
      'Records the correct value of an extracted field as a human decision. Only use values the user stated or explicitly approved.',
    write: true,
    input: confirmInput,
    run: async (args, ctx) => {
      const a = confirmInput.parse(args);
      await call(ctx, {
        method: 'POST',
        path: `/documents/${a.documentId}/field-confirmations`,
        body: { fieldKey: a.fieldKey, value: a.value },
      });
      return { ok: true };
    },
  },
  {
    name: 'upload_document',
    title: 'Upload a document',
    description:
      'Uploads a file (PDF, image, Office, text). Docuvate then recognizes text, labels and fields in the background.',
    write: true,
    input: uploadInput,
    run: async (args, ctx) => {
      const a = uploadInput.parse(args);
      const data = Buffer.from(a.contentBase64, 'base64');
      if (data.length === 0) throw new ToolCallError('contentBase64 is empty or not base64.');
      if (data.length > MAX_UPLOAD_BYTES) throw new ToolCallError('The file is larger than 20 MB.');
      const ext = a.filename.split('.').pop()?.toLowerCase() ?? '';
      const qs = a.folderId ? `?folderId=${a.folderId}` : '';
      const body = await call(ctx, {
        method: 'POST',
        path: `/documents${qs}`,
        multipart: {
          filename: a.filename,
          contentType: MIME_BY_EXTENSION[ext] ?? 'application/octet-stream',
          data,
        },
      });
      const doc = record(record(body).document ?? body);
      const documentId = str(doc.id) ?? '';
      return { id: documentId, status: str(doc.status), link: docLink(ctx, documentId) };
    },
  },
];
