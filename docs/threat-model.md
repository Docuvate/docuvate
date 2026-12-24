# Threat model

Status: reviewed against the code on 2026-12-17; gaps G1, G2, G4, G5, G7, G8, G9 and G11 closed the same day. This is a living document. Every
claim in the "Controls" and "Threats" sections points to the code or deployment that implements it;
anything that could not be verified is marked **unverified**. Findings that are still open are listed in
[Known gaps](#known-gaps) and are also the honest answer to "what is not protected yet".

Report vulnerabilities as described in [SECURITY.md](../SECURITY.md). The operator-facing summary is
[docuvate.de/vertrauen](https://docuvate.de/vertrauen).

## 1. Scope

In scope: the API (`apps/api`), the web app (`apps/web-next`), the Python worker (`apps/worker`), the SFTP
scanner ingest (`apps/sftp-ingest`), the marketplace, connectors, the MCP endpoint and personal access
tokens, and the Kubernetes deployment used for the hosted closed beta (`tafaust/homelab`, namespace
`docuvate-ee`).

Out of scope: the security of the host, the cluster, the registrar and DNS, the operator's workstation, and
third-party services a user connects (Gmail, Outlook, a Paperless-ngx instance). Docuvate protects the
credentials it stores for them, not the services themselves.

## 2. System and trust boundaries

```mermaid
flowchart LR
  U["Browser / user"] -->|HTTPS, session cookie| T[Ingress / Traefik]
  S[Scanner] -->|SFTP :2222| F["sftp-ingest"]
  C[API client / MCP] -->|HTTPS, bearer token| T
  T --> W["web: static app"]
  T --> A["API: NestJS"]
  F -->|service API key| A
  A -->|worker secret| K["Python worker: OCR, ML"]
  A --> P[(PostgreSQL)]
  A --> O[(Object storage)]
  A -->|"HTTPS 443/465/587 only"| X["Mail, OAuth, Paperless"]
  M[Monitoring] -->|metrics port| A
```

Trust boundaries, in the order an attacker meets them:

1. **Internet to ingress.** Everything unauthenticated: login, sign-up, invitation accept, waitlist form,
   `/health`, `/v1/client-errors`, OAuth callbacks.
2. **Authenticated user to API.** Cookie session, personal access token (PAT), or service API key. The
   user's scope (their own account, or a workspace in the hosted edition) decides which rows are visible.
3. **API to worker.** The worker parses untrusted documents; it trusts the API via a shared secret.
4. **API to the outside.** User-supplied URLs and credentials (IMAP, OAuth, Paperless) make the API fetch
   from the network on a user's behalf.
5. **Scanner to SFTP ingest to API.** A separate protocol with its own accounts.
6. **Tenant to tenant** (hosted edition). Users of one workspace must never see another's documents.
7. **Operator plane.** Secrets, backups, monitoring, error reporting.

## 3. Assets

| Asset                                                         | Why it matters                                   | Where it lives                                            |
| ------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| Document files and extracted text, tables, values             | Personal and business data (invoices, contracts) | Object storage, PostgreSQL                                |
| Published structured data and its evidence                    | Feeds decisions and exports                      | PostgreSQL (immutable revisions)                          |
| Embeddings and ML feedback                                    | Derived from documents, can leak content         | PostgreSQL                                                |
| Connector credentials (IMAP, OAuth tokens, Paperless token)   | Access to the user's mailbox and archives        | PostgreSQL, AES-256-GCM                                   |
| OIDC client secrets                                           | Instance login                                   | PostgreSQL, AES-256-GCM                                   |
| Session cookies, PATs, 2FA secrets, passkeys                  | Account takeover                                 | better-auth tables, PATs stored as SHA-256                |
| Service secrets (`BETTER_AUTH_SECRET`, worker, key, DB, SMTP) | Compromise of everything above                   | Environment, Infisical in the hosted setup                |
| Availability on 2-4 vCPU                                      | One heavy request can starve the instance        | Whole deployment                                          |
| Backups                                                       | A full copy of the data                          | `docuvate-backup` volume (not encrypted, no offsite copy) |

## 4. Adversaries

| Adversary                            | Capability assumed                                          |
| ------------------------------------ | ----------------------------------------------------------- |
| Anonymous internet client            | Any request to a public endpoint, automated scanning        |
| Registered user of the same instance | Valid session; tries to reach other users' or tenants' data |
| Malicious document author            | Gets a crafted file ingested (upload, mail, scanner)        |
| Malicious connector target           | Hosts a server the API is told to contact                   |
| Stolen token or phished account      | Everything the victim's session or PAT may do               |
| Curious or compromised operator      | Database or backup access (see gaps)                        |
| Contributor of marketplace content   | Submits schemas and label sets that others adopt            |

Not assumed: an attacker with code execution inside the API pod, or with the encryption keys. These are
outside what the application can defend against; the deployment limits their blast radius (section 6).

## 5. Controls that exist today

Each row names where to look.

### Identity and sessions

- **Registration is closed by default.** After the first user, accounts need an invitation unless
  `DV_ALLOW_SIGNUP=true`; with `DOCUVATE_CLOSED_BETA=true` that flag is ignored and the first admin must use
  `DOCUVATE_BOOTSTRAP_ADMIN_EMAIL` (`modules/auth/infrastructure/signup-policy.ts`, enforced in the
  better-auth user-create hook).
- **better-auth** provides password login, TOTP two-factor, passkeys and optional OIDC
  (`shared/infrastructure/auth/better-auth-runtime.ts`). Installation-level password policy is enforced by
  middleware (`better-auth-password-policy.middleware.ts`).
- **Secret guards.** In production the API refuses to start with a short, default or placeholder
  `BETTER_AUTH_SECRET` (`better-auth-secret.ts`), `WORKER_SECRET` or `DOCUVATE_CONNECTOR_SECRETS_KEY`
  (`crypto/runtime-secrets.ts`). The worker compares its secret in constant time.
- **Brute force.** better-auth's built-in limiter is on in production by default and covers `/sign-in`,
  `/sign-up`, `/change-password`, `/change-email` (rule in its `rate-limiter`; Docuvate does not override it).
  Its storage is in-memory, so the limit is per API replica. Invitation accept
  (`InvitationAcceptRateLimitGuard`), SFTP authentication (`SftpAuthenticateRateLimiter`) and
  `POST /v1/client-errors` (10 per minute per IP, 300 per minute globally) have their own limiters.
- **Request budget.** Every API request counts against a per-client budget shared across replicas in
  Valkey (default 1800 per minute; document uploads 120 per minute; `http/rate-limit.ts`), answering 429
  with `Retry-After`. It fails open when Valkey is unreachable. The client address comes from
  `X-Forwarded-For` only when `DOCUVATE_TRUST_PROXY` says how many proxies to trust. The hosted ingress
  adds its own per-IP limits (Traefik: 50 per second overall, 10 per minute for sign-in and password reset).
- **Audit log.** Every change through an administrator route, every denied attempt on one, access-token
  creation and revocation, and every sign-in is written to the append-only `audit_events` table (a
  trigger rejects updates and deletes; only the retention job, default 400 days, may delete). Rows hold
  actor, scope, action, target id, outcome and client address, never request bodies. Administrators see
  it under Administration → Protokoll (`GET /v1/admin/audit-events`).
- **Administrator routes.** All of them carry `AdminGuard`, which also refuses access tokens; a contract
  test (`admin-route-allowlist.spec.ts`) fails when a route under `/admin` lacks the guard or the list of
  guarded routes changes without review.
- **Cookie attributes.** Not overridden in code, so better-auth's defaults apply (HttpOnly, SameSite=Lax,
  Secure when `BETTER_AUTH_URL` is https). **Unverified in the browser**: the live attributes should be
  checked once with the developer tools.
- **Personal access tokens** are random 256-bit values, stored only as SHA-256, shown once, can expire, and
  carry a `read` or `write` scope; a read token cannot call anything but GET/HEAD/OPTIONS, plus the MCP
  endpoint whose tools check scope themselves (`personal-access-tokens.ts`, `auth.guard.ts`).
  Suspended accounts are rejected for service keys and PATs.
- **Service API keys** (used by sftp-ingest) are compared in constant time (`service-api-key.registry.ts`).

### Tenant isolation

- **Every request runs in a scope.** The authenticated user's id is replaced by the scope id (`inScope` in
  `auth.guard.ts`); repositories filter on it. An attribute-based authorization adapter
  (`abac-authorization.adapter.ts`) decides per document; its matrix is covered by
  `test/integration/abac-document.matrix.integration.spec.ts`.
- **Row-level security** with `FORCE ROW LEVEL SECURITY` and `app.tenant_id` set per transaction
  (`withTenantPgClient`) on: representations and units, label calibration and prototypes, extracted facts
  and their provenance and values, exact-fact index, extraction schemas and their data revisions, feature
  flags, workspace ML settings, recognized-field attempts. `FORCE` matters because the application role is
  the table owner.
- **Marketplace tables are instance-wide by design** (they hold no tenant data); admin review gates what
  becomes visible to others.

- **Calendar links.** `GET /v1/calendar/<token>.ics` is public by design (calendar apps cannot sign
  in). The token is 256 random bits, stored only as SHA-256, shown once, one per person; a new link
  revokes the old one. Each fetch re-checks that the owner is not suspended and reads the workspace they
  belong to now. The feed holds titles, dates and amounts of deadlines, never files. Creation and
  revocation are in the audit log.

### Input handling

- Global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`; RFC 7807 error bodies.
- Upload limit 25 MiB (`@fastify/multipart`), 20 MiB for MCP uploads, 25 MiB default for mail and SFTP
  ingest. Types are decided by content sniffing plus file name, not by the declared MIME
  (`shared/domain/upload-mime-resolve.ts`, `validateScanFile`).
- CORS answers only the configured web origin, with credentials. Public forms (waitlist) may be posted
  from a listed set of origins without credentials (`public-form-cors.ts`).
- OAuth connector callbacks carry a signed `state`; CSRF protection there relies on it, not on the cookie.

### Outbound requests (SSRF)

- `connector-network-guard.ts` resolves the target by DNS and refuses cloud-metadata and link-local
  addresses always, and private, loopback and CGNAT ranges whenever `DOCUVATE_MULTI_TENANT` is set or
  `DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS` is false. The Paperless adapter also rejects embedded credentials,
  query strings, non-http schemes, more than 3 redirects and oversized downloads.
- The hosted deployment sets `DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS=false` and adds a Kubernetes egress policy
  for the API that allows only public addresses on ports 443, 465 and 587
  (`ce/base/kustomization.yaml`, `docuvate-api-external-egress`), so the application check has a second
  layer.

### Secrets at rest

- Connector credentials, mail OAuth app secrets and OIDC client secrets are encrypted with AES-256-GCM, a
  random 12-byte IV per value, key derived by scrypt from `DOCUVATE_CONNECTOR_SECRETS_KEY` with a
  per-purpose salt (`crypto/secret-box.ts`). Each value carries a key id, so the key can be rotated:
  the old key moves to `DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS`, `secrets:reseal` re-encrypts, then the
  old key is dropped. OAuth `state` is signed with the same key and accepted with the previous one.
- Secrets are never committed: the homelab repository is scanned with gitleaks and values come from
  Infisical; the secret-init job generates random service secrets.
- Error reporting (`SENTRY_DSN`, optional) strips request bodies, query strings, user and local variables
  before sending (`error-reporting.ts`, worker `observability.py`).

### Deployment

- Default-deny NetworkPolicies in `docuvate-ee`; the web pod accepts traffic from the public ingress only;
  the metrics port (9464) accepts only the `monitoring` namespace; the worker has no ingress.
- Live response headers on `app.docuvate.de` (checked 2026-12-17): HSTS, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- **Content-Security-Policy** from the web image's nginx (`apps/web-next/nginx-security-headers.conf`), so
  every deployment gets it: scripts, styles, fonts and connections only from the app's own origin
  (`'unsafe-inline'` for styles only), no plugins, no framing. Fonts are self-hosted (no request to Google),
  inline scripts moved to files, and pdf.js runs with `isEvalSupported: false`.
  Checked headless with the real nginx config: no violations on sign-in and a rendered PDF.
- Request logs contain method, path, host and client address; no query strings (`http/request-log.ts`).
- Backups run nightly and a weekly job restores the newest dump into a throwaway database and checks
  tables, migrations, users and that every document's file exists (`docuvate-restore-test`).

## 6. Threats

Status: **Mitigated** (control exists and is tested or verified), **Partial** (control exists but with a
gap), **Open** (see [Known gaps](#known-gaps)).

### Internet to ingress

| ID  | Threat                                            | Mitigation                                                                                    | Status    |
| --- | ------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------- |
| T1  | Credential stuffing, password guessing            | better-auth limiter, request budget in Valkey, ingress limits, password policy, 2FA, passkeys | Mitigated |
| T2  | Self-registration by strangers                    | Invite-only, closed-beta bootstrap address                                                    | Mitigated |
| T3  | Flooding public endpoints                         | Request budget per client (uploads separately), body and upload limits                        | Mitigated |
| T4  | XSS leading to API calls with the victim's cookie | React escaping, SameSite cookie, HttpOnly session, strict CSP                                 | Mitigated |
| T5  | Clickjacking, MIME sniffing                       | `X-Frame-Options: DENY`, `nosniff` at the ingress                                             | Mitigated |
| T6  | Information leak via errors and logs              | RFC 7807 errors without stack traces; Sentry scrub; logs without query strings                | Mitigated |

### Authenticated user to API

| ID  | Threat                                                   | Mitigation                                                                              | Status                                                |
| --- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| T7  | Reading or changing another user's or tenant's documents | Scope filter, ABAC adapter and matrix test, RLS (FORCE) on derived data                 | Partial (core tables rely on application filters, G3) |
| T8  | Privilege escalation to instance admin                   | `AdminGuard` on every admin route (contract test), roles from installation membership   | Mitigated                                             |
| T9  | Stolen or leaked PAT                                     | Hashed storage, expiry, read-only scope, suspended accounts rejected                    | Mitigated (no IP binding, accepted)                   |
| T10 | Malicious marketplace content                            | Admin review before listing, React escaping, no executable content in schemas or labels | Mitigated                                             |
| T11 | Repudiation: no trace of who changed what                | Append-only audit log of admin changes, denials, tokens, sign-ins                       | Mitigated                                             |

### Documents and the worker

| ID  | Threat                                                | Mitigation                                                                                         | Status                                                   |
| --- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| T12 | Crafted PDF or image exploits a parser                | Parsing in a child process per job inside a separate pod, no inbound exposure, non-root containers | Partial (no malware scan, no seccomp profile per parser) |
| T13 | Decompression or page-count bombs exhaust CPU and RAM | 25 MiB upload cap, page cap (1000), image pixel cap, per-job deadline, OOM-isolated child          | Mitigated                                                |
| T14 | Forged request to the worker                          | Shared secret (no defaults in production, constant-time compare), no ingress to the worker         | Mitigated                                                |
| T15 | Extracted text steers ML to leak other tenants' data  | No LLM in the core pipeline and no cross-tenant retrieval; per-scope embeddings and calibration    | Mitigated                                                |

### API to the outside (connectors)

| ID  | Threat                                                         | Mitigation                                                               | Status                                                                                               |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| T16 | SSRF to cluster services, metadata, localhost                  | DNS-resolving guard, redirect cap, hosted egress policy                  | Mitigated in hosted; **self-hosted single-user installs deliberately allow private networks** (flag) |
| T17 | DNS rebinding between check and connect                        | Guard resolves and checks; egress policy blocks private ranges in hosted | Partial (resolution and connection are separate calls in the adapters, **unverified**)               |
| T18 | Theft of stored mailbox or OAuth credentials from the database | AES-256-GCM, key outside the database, refused defaults, rotation        | Mitigated                                                                                            |
| T19 | Oversized or hostile attachments from a mailbox                | Size limit and type check before ingest                                  | Mitigated                                                                                            |

### SFTP scanner ingest

| ID  | Threat                                             | Mitigation                                                                                       | Status                                                                |
| --- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| T20 | Guessing scanner credentials                       | Per-account credentials, rate limiter keyed by client address and user, audit table              | Mitigated                                                             |
| T21 | Scanner of tenant A writing into tenant B          | Account maps to exactly one user and scope; the ingest service uses a service key                | Mitigated (**unverified** end to end for multi-tenant, see E2E tests) |
| T22 | Public exposure of port 2222 widens attack surface | Not exposed in the hosted beta; scan-to-email through the IMAP connector is the recommended path | Decision pending                                                      |

### Operator plane

| ID  | Threat                                           | Mitigation                                                                    | Status                                      |
| --- | ------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------- |
| T23 | Backup theft or loss                             | Backups stay on the cluster volume; restore tested weekly                     | Open: not encrypted, no offsite copy (G6)   |
| T24 | Secrets in git or logs                           | gitleaks, Infisical, scrubbing in error reports                               | Mitigated                                   |
| T25 | Metrics or admin UIs reachable from the internet | Metrics on a separate port behind a NetworkPolicy; admin UIs behind Authentik | Mitigated                                   |
| T26 | Silent outage or data corruption                 | External status check, vmalert rules, weekly restore test                     | Mitigated (alert delivery needs `NTFY_URL`) |

## Known gaps

IDs are referenced above.

### Open

| ID  | Gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Risk                                                                     | Plan                                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G3  | Core tables (`documents`, tags, folders and similar) are isolated by application filters only. Five derived tables (`document_embeddings`, `document_text_chunks`, `embedding_density_*`, `document_tag_suggestions`, `document_duplicate_candidates`) have RLS enabled but not forced, so the owner role bypasses it. Forcing it today would silently empty search, tag suggestions, duplicates and the review queue: about a dozen repositories query these tables without `withTenantPgClient`, and background jobs read across tenants on purpose. | Medium (defence in depth; one missed filter becomes a cross-tenant leak) | Set `app.tenant_id` for every request-scoped connection (request context), move the cross-tenant jobs to an explicit role, then `FORCE` the five tables and add `documents`. Until then the ABAC matrix and per-module isolation tests are the guard. |
| G6  | Backups are unencrypted and live on the same cluster; there is no offsite copy. The trust page says so.                                                                                                                                                                                                                                                                                                                                                                                                                                                | Medium                                                                   | Encrypted offsite copy (restic to a storage box), planned.                                                                                                                                                                                            |
| G10 | Cookie attributes and DNS-rebinding behaviour of the connector adapters are assumed, not tested.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Low-Medium                                                               | One browser check of the cookies; a unit test that the connection uses the address that was checked.                                                                                                                                                  |

### Closed on 2026-12-17

| ID  | Was                                                                                                        | Now                                                                                                                                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Public default values for `DOCUVATE_CONNECTOR_SECRETS_KEY` and `WORKER_SECRET`; worker compared with `!=`. | Production API refuses to start with missing, short or published values; worker uses `hmac.compare_digest`; Compose and the quickstart generate both.                                                                                                |
| G2  | One key, no key id, no rotation.                                                                           | Key id in every ciphertext, previous keys accepted, `secrets:reseal` re-encrypts connector credentials, mail OAuth app secrets and OIDC client secrets.                                                                                              |
| G4  | No CSP; fonts from Google.                                                                                 | Strict CSP from the web image; self-hosted fonts; no inline scripts; pdf.js without eval.                                                                                                                                                            |
| G5  | No audit log beyond SFTP.                                                                                  | Append-only `audit_events` with retention, admin view.                                                                                                                                                                                               |
| G7  | Worker limits unverified.                                                                                  | Explicit page cap (`DOCUVATE_EXTRACT_MAX_PAGES`, 1000) and image pixel cap (`DOCUVATE_MAX_IMAGE_PIXELS`, 60 M) before parsing; per-job deadline and OOM-isolated child were already there. No malware scan (accepted: documents are never executed). |
| G8  | No application rate limit.                                                                                 | Valkey-backed request budget per client, separate upload budget, `DOCUVATE_TRUST_PROXY`.                                                                                                                                                             |
| G9  | No test over all admin routes.                                                                             | Contract test with an allowlist; inline admin checks replaced by `AdminGuard`.                                                                                                                                                                       |
| G11 | Query strings in request logs.                                                                             | Request serializer logs the path only.                                                                                                                                                                                                               |

## 7. Responsibilities when you self-host

The defaults are tuned for a single trusted user on a private network. Before exposing an instance:

1. Set `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` and `WORKER_SECRET` to long random values
   (a production API refuses to start otherwise; `scripts/quickstart.sh` generates them).
2. Terminate TLS in front of the app and add HSTS there; the web image already sends the CSP. Behind a
   reverse proxy set `DOCUVATE_TRUST_PROXY` (number of proxies; for a proxy that connects from a public
   address, its IP or CIDR) so rate limits and the audit log see client addresses.
3. Keep the worker, PostgreSQL, object storage and the metrics port off the public network.
4. For more than one user, set `DOCUVATE_MULTI_TENANT=true` (or `DV_CONNECTOR_ALLOW_PRIVATE_NETWORKS=false`)
   so connectors cannot reach your internal network.
5. Keep registration closed (`DV_ALLOW_SIGNUP` unset) and invite users.
6. Encrypt and copy backups elsewhere; test a restore.
7. Rotate any secret that was ever committed, pasted into chat or printed to logs.

## 8. How this is verified

| Claim                         | Evidence                                                                                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document authorization        | `test/integration/abac-document.matrix.integration.spec.ts` and the per-module integration tests                                                               |
| RLS on derived data           | `tenant-representation-cross-tenant-leak` and `exact-facts` integration tests (run as `docuvate_rls_enforcer`); migration baseline test                        |
| SSRF guard                    | `connector-network-guard.spec.ts`, `paperless-url-security.spec.ts`                                                                                            |
| Secrets and auth guards       | `oidc-client-secret.codec.spec.ts`, `better-auth-secret.spec.ts`, `auth.guard.spec.ts`, `admin.guard.spec.ts` (no spec yet for the connector credential codec) |
| Heartbeat, metrics, scrubbing | `metrics.spec.ts`, `test_observability.py`                                                                                                                     |
| Restore                       | `docuvate-restore-test` CronJob, last manual run OK on 2026-12-17                                                                                              |

Review this document when you add an endpoint that accepts a URL or a file, a new credential type, a new
tenant-scoped table, a new service-to-service call, or a public route. A change that closes a gap should
update its row in the same pull request.
