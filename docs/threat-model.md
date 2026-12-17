# Threat model

Status: reviewed against the code on 2026-12-17 (`main` at `474fe2bc`). This is a living document. Every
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
- **Auth secret guard.** In production the API refuses to start with a short, default or placeholder
  `BETTER_AUTH_SECRET` (`better-auth-secret.ts`).
- **Brute force.** better-auth's built-in limiter is on in production by default and covers `/sign-in`,
  `/sign-up`, `/change-password`, `/change-email` (rule in its `rate-limiter`; Docuvate does not override it).
  Its storage is in-memory, so the limit is per API replica. Invitation accept
  (`InvitationAcceptRateLimitGuard`), SFTP authentication (`SftpAuthenticateRateLimiter`) and
  `POST /v1/client-errors` (10 per minute per IP, 300 per minute globally) have their own limiters.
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

- Connector credentials and OIDC client secrets are encrypted with AES-256-GCM, a random 12-byte IV per
  value, key derived by scrypt from `DOCUVATE_CONNECTOR_SECRETS_KEY`.
- Secrets are never committed: the homelab repository is scanned with gitleaks and values come from
  Infisical; the secret-init job generates random service secrets.
- Error reporting (`SENTRY_DSN`, optional) strips request bodies, query strings, user and local variables
  before sending (`error-reporting.ts`, worker `observability.py`).

### Deployment

- Default-deny NetworkPolicies in `docuvate-ee`; the web pod accepts traffic from the public ingress only;
  the metrics port (9464) accepts only the `monitoring` namespace; the worker has no ingress.
- Live response headers on `app.docuvate.de` (checked 2026-12-17): HSTS, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- Backups run nightly and a weekly job restores the newest dump into a throwaway database and checks
  tables, migrations, users and that every document's file exists (`docuvate-restore-test`).

## 6. Threats

Status: **Mitigated** (control exists and is tested or verified), **Partial** (control exists but with a
gap), **Open** (see [Known gaps](#known-gaps)).

### Internet to ingress

| ID  | Threat                                            | Mitigation                                                                                 | Status                                       |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------- |
| T1  | Credential stuffing, password guessing            | better-auth limiter (per replica), password policy, 2FA, passkeys                          | Partial (no global or distributed limit, G8) |
| T2  | Self-registration by strangers                    | Invite-only, closed-beta bootstrap address                                                 | Mitigated                                    |
| T3  | Flooding public endpoints                         | Limiter on client-errors, invitation accept; body and upload limits                        | Partial (G8)                                 |
| T4  | XSS leading to API calls with the victim's cookie | React escaping, SameSite cookie, HttpOnly session; **no CSP**                              | Open (G4)                                    |
| T5  | Clickjacking, MIME sniffing                       | `X-Frame-Options: DENY`, `nosniff` at the ingress                                          | Mitigated                                    |
| T6  | Information leak via errors and logs              | RFC 7807 errors without stack traces; Sentry scrub; logs keep URLs including query strings | Partial (G11)                                |

### Authenticated user to API

| ID  | Threat                                                   | Mitigation                                                                              | Status                                                |
| --- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| T7  | Reading or changing another user's or tenant's documents | Scope filter, ABAC adapter and matrix test, RLS (FORCE) on derived data                 | Partial (core tables rely on application filters, G3) |
| T8  | Privilege escalation to instance admin                   | `AdminGuard` (`admin.guard.spec.ts`), roles from installation membership                | Partial (no test walks every admin route, G9)         |
| T9  | Stolen or leaked PAT                                     | Hashed storage, expiry, read-only scope, suspended accounts rejected                    | Mitigated (no IP binding, accepted)                   |
| T10 | Malicious marketplace content                            | Admin review before listing, React escaping, no executable content in schemas or labels | Mitigated                                             |
| T11 | Repudiation: no trace of who changed what                | SFTP ingest audit table only; **no general audit log for admin and security events**    | Open (G5)                                             |

### Documents and the worker

| ID  | Threat                                                | Mitigation                                                                                      | Status                                                        |
| --- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| T12 | Crafted PDF or image exploits a parser                | Parsing in a separate worker process and pod, no inbound exposure, non-root containers          | Partial (no per-file sandbox, no malware scan, G7)            |
| T13 | Decompression or page-count bombs exhaust CPU and RAM | 25 MiB upload cap, worker capacity slots (`/health/capacity`), pod limits                       | Partial (no explicit page, pixel or time limits verified, G7) |
| T14 | Forged request to the worker                          | Shared secret header, worker not reachable from outside the namespace                           | Partial (default secret value, non-constant-time compare, G1) |
| T15 | Extracted text steers ML to leak other tenants' data  | No LLM in the core pipeline and no cross-tenant retrieval; per-scope embeddings and calibration | Mitigated                                                     |

### API to the outside (connectors)

| ID  | Threat                                                         | Mitigation                                                               | Status                                                                                               |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| T16 | SSRF to cluster services, metadata, localhost                  | DNS-resolving guard, redirect cap, hosted egress policy                  | Mitigated in hosted; **self-hosted single-user installs deliberately allow private networks** (flag) |
| T17 | DNS rebinding between check and connect                        | Guard resolves and checks; egress policy blocks private ranges in hosted | Partial (resolution and connection are separate calls in the adapters, **unverified**)               |
| T18 | Theft of stored mailbox or OAuth credentials from the database | AES-256-GCM with a key that is not in the database                       | Partial (no rotation, insecure fallback key, G1 and G2)                                              |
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

Ordered by risk. IDs are referenced above. None of these has a CVE-style public exposure on the hosted
beta (the hosted deployment sets random secrets and the private-network flag), but each matters for
self-hosters or for opening the hosted service up.

| ID  | Gap                                                                                                                                                                                                                                                                                                                                                                                                  | Risk                                                                        | Suggested fix                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| G1  | `DOCUVATE_CONNECTOR_SECRETS_KEY` falls back to a public default in three places, and `WORKER_SECRET` falls back to `worker-shared-secret` in the API adapters and the worker. Unlike `BETTER_AUTH_SECRET` there is no production guard. The worker compares with `!=`, not in constant time.                                                                                                         | High (self-hosted misconfiguration; credentials encrypted with a known key) | Fail startup in production when either value is unset or a known default; use `hmac.compare_digest` in the worker.   |
| G2  | Connector and OIDC secrets use a single key with a fixed scrypt salt and no key id, so the key cannot be rotated without a re-encryption script.                                                                                                                                                                                                                                                     | Medium                                                                      | Prefix ciphertext with a key id, accept a list of keys, add a re-encrypt command.                                    |
| G3  | Core tables (`documents`, tags, folders and similar) are isolated by application filters only. Five derived tables (`document_embeddings`, `document_text_chunks`, `embedding_density_*`, `document_tag_suggestions`, `document_duplicate_candidates`) have RLS enabled but not forced, so the owner role bypasses it. The `docuvate_rls_enforcer` role exists but is used by tests, not at runtime. | Medium (defence in depth; one missed filter becomes a cross-tenant leak)    | `FORCE` RLS on the five tables; extend RLS to `documents` and run queries as a non-owner role with `SET LOCAL ROLE`. |
| G4  | No Content-Security-Policy on the app (verified live) or in the repository's nginx configuration. HSTS has no `includeSubDomains` or `preload`.                                                                                                                                                                                                                                                      | Medium                                                                      | Add a strict CSP at the ingress (report-only first), then enforce.                                                   |
| G5  | No general audit log. Only SFTP ingest events are recorded. Role changes, suspensions, invitations, token creation and schema publication leave no tamper-evident trail.                                                                                                                                                                                                                             | Medium                                                                      | Append-only `audit_events` table written from the use cases, visible to admins.                                      |
| G6  | Backups are unencrypted and live on the same cluster; there is no offsite copy. The trust page says so.                                                                                                                                                                                                                                                                                              | Medium                                                                      | Encrypted offsite copy (restic to a storage box), planned.                                                           |
| G7  | Worker input limits are not verified: page count, pixel count and wall-clock time per document, and no malware scan. Container isolation is the only sandbox. Per-pod hardening (`runAsNonRoot`, seccomp, dropped capabilities) was seen in the manifests but not audited for every workload.                                                                                                        | Medium                                                                      | Add explicit limits and a per-file timeout, document them, audit every pod's `securityContext`.                      |
| G8  | No global API rate limit and no limit on upload or ML-heavy endpoints; auth limits are in-memory per replica. On 2-4 vCPU one client can exhaust the instance.                                                                                                                                                                                                                                       | Medium-High for open registration                                           | Fastify rate limiter with Valkey (ADR 003) per user and IP; separate budget for uploads.                             |
| G9  | Admin routes are covered by guards, but there is no test that walks every route as a non-admin.                                                                                                                                                                                                                                                                                                      | Medium                                                                      | Generated test over the OpenAPI document: call each admin route as a normal user and expect 403.                     |
| G10 | Cookie attributes and DNS-rebinding behaviour of the connector adapters are assumed, not tested.                                                                                                                                                                                                                                                                                                     | Low-Medium                                                                  | One browser check of the cookies; a unit test that the connection uses the address that was checked.                 |
| G11 | The default Fastify logger records request URLs including query strings (OAuth `code` and `state` on callbacks); no redaction is configured.                                                                                                                                                                                                                                                         | Low                                                                         | Log paths without query strings or add redaction.                                                                    |

## 7. Responsibilities when you self-host

The defaults are tuned for a single trusted user on a private network. Before exposing an instance:

1. Set `BETTER_AUTH_SECRET`, `DOCUVATE_CONNECTOR_SECRETS_KEY` and `WORKER_SECRET` to long random values
   (the first is checked at startup, the other two are not yet, see G1).
2. Terminate TLS in front of the app and add the security headers listed in section 5.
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
