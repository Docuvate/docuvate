# SFTP scanner ingest

Docuvate supports scanner uploads in two ways:

1. **Built-in SFTP inbox** (`sftp-ingest` service): printers upload directly to Docuvate.
2. **SFTP fetch connector**: Docuvate pulls files from an existing SFTP server or NAS.

## Built-in SFTP inbox

### Data model (3NF)

- Account labels: junction table `sftp_ingress_account_labels` (no label id arrays on the account row).
- Ingest events: scoped by `account_id` only; owner user is resolved via the account (no duplicated `user_id`).
- Login audit: either `account_id` or `attempted_username`, never both (username is not stored when the account is known).
- Pull connector settings: encrypted blob on `connector_installations`; `sftp_pull_sync_state` holds only last-run metadata (no ingest job queue in JSON).

### Network

- Default port: **2222** (configure `SFTP_INGEST_PORT` / `DOCUVATE_SFTP_PUBLIC_PORT`).
- Open the port on your firewall or forward it to the Docuvate host.
- Protocol: **SFTP only** (no shell, no port forwarding).

### Credentials

Create an access under **Settings → Connections → Scanner inbox (SFTP)**.

Each access has a unique username, password (stored hashed on the server) and optional SSH public key. Passwords are shown once when the access is created.

### Host key

The `sftp-ingest` service generates or loads an Ed25519 host key in its data volume. The SHA-256 fingerprint is shown in the setup wizard (admins see it on the card as well) and at `GET http://<sftp-ingest>:8080/host-key`.

**Always verify the fingerprint on the printer** before saving the server profile. If the fingerprint changes unexpectedly, stop using the connection until your administrator confirms the server identity.

### Folder layout on the device

- Use remote path **`/`** (root of the access). Docuvate maps subfolders to your library when **Map subfolders** is enabled on the access.
- Scanners often create dated subfolders (for example `2026/04/08/`). That is fine when subfolder mapping is on.
- Temporary names (`.tmp`, `.part`, `~`) are ignored until the final file is closed or renamed.

### Processing

Files are ingested after the SFTP upload completes (close/rename) and size is stable.

Allowed types: PDF, JPEG, PNG, TIFF. Maximum size matches the Docuvate web upload limit (25 MiB by default). Duplicates use the normal Docuvate dedup pipeline.

In the library, documents from this channel show the source **Scanner inbox** / **Scanner-Eingang**.

### Service API

The Go service calls `/v1/sftp-ingress/service/*` with a service API key that includes the `sftp_ingress:service` claim (`DOCUVATE_SERVICE_API_KEYS`).

Audit events (login success, failure, lockout) are recorded as `sftp.login_ok`, `sftp.login_failed`, and `sftp.login_locked`.

## Hosted, multi-tenant operation

One `sftp-ingest` serves every tenant of a hosted installation (app.docuvate.de). What keeps tenants
apart and keeps one tenant from degrading the service for the others:

| Concern | Measure |
|---|---|
| Isolation | Each ingress account belongs to one user (tenant); its staging directory is `<data>/<accountId>`, uploads only (no read, list, delete, shell, forwarding). The API derives the owner from the account, never from the request. Pull requests carry `X-Docuvate-Tenant` for fair use only; access is checked in the API. |
| Usernames | One namespace for all tenants. With `DOCUVATE_MULTI_TENANT=true` a chosen name always gets a random suffix (`office-3fa9c1`), so creating an account never reveals other tenants' names; generated names (`scan-<10 hex>`) carry nothing derived from the tenant. |
| Brute force | API: 30 password checks per scanner address and 10 per username per minute (keyed on the scanner's address that sftp-ingest reports, not on the sftp-ingest pod). sftp-ingest: 30 attempts per address per minute; lockouts per username **and** address, so failures from elsewhere cannot lock a tenant's own scanner out. |
| Resources | `DOCUVATE_SFTP_MAX_CONNECTIONS` (64), `…_PER_IP` (8) checked before authentication; `DOCUVATE_SFTP_MAX_SESSIONS_PER_ACCOUNT` (4); pending bytes per account (`DOCUVATE_SFTP_MAX_PENDING_BYTES`), counted over all its open uploads, and at most 10,000 waiting files and folders; one finished file per account and three overall are handed to the API at a time; a connection without an SFTP session is closed after a minute; `DOCUVATE_SFTP_MAX_FILES_PER_DAY` (1000) per account in the API. Pull gateway: `DOCUVATE_SFTP_PULL_MAX_CONCURRENT` (16) and `…_PER_TENANT` (2), host-key probes 10 per tenant per minute, listings capped at 500, each operation at 100 seconds and 64 MiB received. |
| Outbound (pull) | Only public addresses: loopback, private, link-local/metadata, CGNAT (100.64/10, used by overlay VPNs), 0/8, 192.0.0/24, 198.18/15, 240/4 and the IPv6 ranges that embed an IPv4 address (NAT64, Teredo, 6to4) are refused, and the gateway dials the address it checked (no DNS rebinding). Ports: 22 or ≥ 1024. Restrict egress in the network as well (see the Kubernetes NetworkPolicy in the homelab component). Host keys are pinned (SHA-256 fingerprint). |
| Secrets | Ingress passwords are Argon2id hashes; pull credentials are encrypted with `DOCUVATE_CONNECTOR_SECRETS_KEY`. The service key between API and sftp-ingest is generated per installation. |

Exposing port 2222 publicly: the per-address limits need the real client address, so the Service
needs `externalTrafficPolicy: Local` (or PROXY protocol at the load balancer). Behind SNAT every
scanner would share one address.

## Device setup examples

Use **SFTP** (not FTP or FTPS unless the device explicitly supports SFTP). Enter the server address and port from Docuvate, path `/`, and the username/password or SSH key from the access.

| Vendor | Where to configure | Notes |
| --- | --- | --- |
| **Brother** | Scan to FTP/SFTP (model-dependent) | Choose SFTP, disable passive FTP. Verify host key fingerprint when prompted. |
| **HP** | Embedded Web Server → Scan / Digital Sending → SFTP | Some models label this “Send to Network Folder (SFTP)”. Use port 2222 if that is your public port. |
| **Canon** | imageRUNNER / SEND → Address Book → File | Protocol SFTP. Store fingerprint after first connection test. |
| **Epson** | Document Capture Pro / printer panel → Scan to Server (SFTP) | Path `/`, no chroot prefix unless your admin documented one. |
| **Generic** | “Scan to server”, “Network folder”, or “SFTP storage” | Server = Docuvate host, port = published SFTP port, authentication = password or public key. |

If the device cannot show a fingerprint, use a one-time test from a trusted PC with `ssh-keygen -lf` against the same host and port, or ask your administrator for the fingerprint from the Connections page.

## SFTP fetch connector

Configure **Fetch from SFTP server** under Connections.

- **Host key pinning** is required: run connection test, confirm the SHA-256 fingerprint, then save.
- Set poll interval and whether imported files are deleted or moved to a subfolder.

Pull operations run through the Go `sftp-ingest` gateway (no native `ssh2` build in the API).

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Login fails | Access revoked? Username/password correct? Too many attempts (temporary lockout)? |
| Upload rejected in UI | File type, size limit (`DOCUVATE_SFTP_INGEST_MAX_BYTES`), or empty file |
| Fingerprint missing in UI | Set `DOCUVATE_SFTP_HOST_KEY_FINGERPRINT` or ensure `sftp-ingest` is running |
| Ingest never runs | API reachable from `sftp-ingest`, service key claim present |

## Kubernetes

When cluster manifests are available, expose Service port 2222 for `sftp-ingest` and mount a persistent volume for `/data` (host key and staging).
