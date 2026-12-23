# MCP server and personal access tokens

Docuvate includes a [Model Context Protocol](https://modelcontextprotocol.io) server, so AI
assistants (Claude, ChatGPT, Cursor, local models via MCP clients) can search a user's documents
and read their extracted data. It is part of Docuvate CE and needs no extra service.

## Endpoint

`POST https://<your-host>/api/v1/mcp`. Streamable HTTP transport, stateless, JSON responses
(no SSE stream, no session id). Protocol versions 2025-06-18, 2025-03-26 and 2024-11-05.

Authenticate with a **personal access token**: `Authorization: Bearer dvt_…`. Browser cookies
are refused on this endpoint, so a web page cannot drive the API through a model.

## Personal access tokens

Users create tokens under **Einstellungen → API und KI-Assistenten** (or `POST /v1/access-tokens`
while signed in). A token:

- acts with the rights of the user who created it, and only within that user's tenant;
- is `read` (GET routes and read-only tools) or `write` (also uploads, labels, value confirmations);
- can expire after 30, 90 or 365 days or never; it can be revoked at any time;
- is shown once and stored only as a SHA-256 hash;
- cannot create, list or revoke tokens, and cannot use administration routes.

A user can hold at most 25 active tokens. `last_used_at` is updated at most once a minute.

The same tokens work for the REST API (`/api/v1/...`) and the Node SDK.

## Tools

| Tool | Scope | What it does |
| --- | --- | --- |
| `search_documents` | read | Full-text and semantic search with snippets |
| `list_documents` | read | Newest documents, filter by label, folder, status, date |
| `get_document` | read | Metadata, labels, extracted fields (confidence, confirmed by a person), recognized text |
| `list_labels` | read | Labels and their ids |
| `list_schemas` | read | Extraction schemas and their fields |
| `get_schema_data` | read | Data view of a schema, `published` (reviewed, immutable) or `current` |
| `add_label` / `remove_label` | write | Label a document |
| `confirm_field` | write | Record the correct value of a field as a human decision |
| `upload_document` | write | Upload a file (base64, max 20 MB) |
| `list_folders` | read | Folders and their ids |
| `move_document` | write | Move a document into a folder |
| `list_orders` | agent | Orders waiting for this agent |
| `submit_result` | agent | Deliver the result of an order |

No tool deletes anything. Every tool calls the REST API in-process with the caller's token, so
authorization, validation, tenant isolation and audit behave exactly as for direct API calls.

## Agents

An agent (**Agenten → Agent verbinden**, `POST /v1/agents`) is a client with its own key. The key
works on this endpoint only, not on the REST API. The owner decides per agent:

- **rights**: `read` (search and answer), `suggest` (results wait under *Aufgaben* until a person
  accepts them) or `act` (may also move and label documents);
- **scope**: all documents, one folder with everything below it, or one label. If that folder or
  label is deleted, the agent sees nothing until a new scope is set.

Docuvate never calls the agent. The agent asks for work with `list_orders` and answers with
`submit_result`; orders come from a person or from an automation. Confirming values, publishing,
deleting and sending documents elsewhere always stays with people. Switching an agent off or
removing it ends its access at once.

## Client setup

Claude Code:

```sh
claude mcp add --transport http docuvate https://<your-host>/api/v1/mcp \
  --header "Authorization: Bearer dvt_…"
```

Clients with a JSON configuration:

```json
{
  "mcpServers": {
    "docuvate": {
      "type": "http",
      "url": "https://<your-host>/api/v1/mcp",
      "headers": { "Authorization": "Bearer dvt_…" }
    }
  }
}
```

Connectors in claude.ai and ChatGPT need OAuth instead of a static token; that is planned.

## Operations

- Reverse proxies must pass `Authorization` through and allow `POST /api/v1/mcp`.
- Failed tool calls return `isError: true` with a readable message; unexpected server errors are
  logged with the request id (`unhandled error`).
