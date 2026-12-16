# Web app rebuild ("web-next")

Decision (Thomas, 15.12.2026): rebuild the web app from scratch as the "Docuvate Next" prototype
(claude.ai artifact YZaw7QA887W4aP2pYy4jpT), 1:1, with the Docuvate logo and mascots. Only the web
app is rebuilt; API, worker/ML, database, auth and tenant isolation stay. app.docuvate.de switches
when the prototype is implemented; then `apps/web` is deleted and `apps/web-next` takes its place
(image, nginx config, homelab manifests).

## State (16.12.2026): web-next serves app.docuvate.de
web-next owns `/` with path routes (`/documents`, `/doc/<id>`, `/settings/<area>`; old `#` links are converted on load). The classic app is built under `/classic/` and still serves the
paths web-next has not rebuilt yet; nginx routing lives in `apps/web/nginx-routes.conf`, included by
every server config (image, Helm, Kustomize, homelab ConfigMap). Old deep links (`/documents/:id`,
`/settings/connectors`, `/settings/account-security`) redirect to their new paths.

| Screen | Backed by | Status |
|---|---|---|
| Sign-in | Better Auth client: password, TOTP / recovery code, passkey, forgotten password | done |
| Reset password, invitation | `/reset-password`, `/invite` (no session) | done |
| Übersicht, Eingang, Dokumente, Import, Editor, Prüfen, Duplikate | see below | done |
| Schemas | create, draft autosave, labels, publish/versions, JSON import/export, from examples, **Qualität** (`GET /extraction-schemas/:id/quality`) | done; schema test runs need a worker API |
| Datenansichten | schema data, publish, revisions, CSV | done |
| Connectoren | setup from plugin descriptors (OAuth start, SFTP host-key probe, folder/label pickers), rename, disconnect; SFTP scanner inbox accounts | done; source selection and Paperless import runs still classic (`/settings/connectors/:plugin/:id`) |
| Einstellungen | general, analysis, **account security** (password, passkeys, two-factor), members | done; member administration still classic |
| Automationen | — | removed until a rules backend exists |
| Suche | hybrid search API | done; question answering needs a QA API |

Before deleting `apps/web`: connector source selection and Paperless import runs, the
e2e suite against web-next (including the contrast screenshots, which are skipped
for the classic screens since the switch). Then drop `/classic/`.

## Plan: replace sample data with the API, screen by screen
Each step: API adapter (`src/api/*`) that maps DTOs to the prototype's shapes, then remove the
sample constant. Same-origin `/api/v1`, Better Auth session cookie.

1. Session: sign-in screen (Better Auth email/password + passkey), sign-out, 401 → sign-in;
   workspace switcher shows the user's tenants (multi-tenancy plan).
2. Library + Übersicht + Eingang: `GET /documents` (cursor), folders, labels, saved views,
   dashboard statistics, review queue summary, jobs.
3. Import drawer: `POST /documents` upload (multi-file, progress), duplicate hints.
4. Editor: original via `/documents/:id/content` (pdf.js), layout IR → objects (headings, text,
   tables, images, fields), regions API for manual objects, field decisions, publish revisions,
   undo/redo as local history over API mutations.
5. Prüfen: review queue + field decisions + keyboard flow.
6. Duplikate: duplicate stacks + decisions.
7. Schemas: extraction-schemas API (draft, publish, activate), templates, test run.
8. Datenansichten: data views, layers, publish, revisions, CSV.
9. Labels, Connectoren (installations + catalog), Einstellungen.
10. Automationen: needs a rules backend first; until then the screen is not shipped.
11. Switch: Dockerfile/nginx for web-next, e2e suite against web-next, homelab image swap,
    delete `apps/web`.
