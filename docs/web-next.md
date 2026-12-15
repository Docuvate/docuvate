# Web app rebuild ("web-next")

Decision (Thomas, 15.12.2026): rebuild the web app from scratch as the "Docuvate Next" prototype
(claude.ai artifact YZaw7QA887W4aP2pYy4jpT), 1:1, with the Docuvate logo and mascots. Only the web
app is rebuilt; API, worker/ML, database, auth and tenant isolation stay. app.docuvate.de switches
when the prototype is implemented; then `apps/web` is deleted and `apps/web-next` takes its place
(image, nginx config, homelab manifests).

## State (15.12.2026, live at app.docuvate.de/next/, verified against the real backend)
No mocked API anywhere; where the UI needed something the API lacked, the API was extended.

| Screen | Backed by | Status |
|---|---|---|
| Sign-in, session, sign-out | Better Auth | done; passkey sign-in open |
| Übersicht, Eingang | documents, dashboard statistics, duplicate sets | done |
| Dokumente (library) | documents, folders (create), move, labels, CSV export | done |
| Import | `POST /documents` (multi-file), background refresh while processing | done |
| Editor | original via pdf.js, layout IR objects, regions API (field, table, **block** corrections, **set_grid**), undo/redo over API mutations, document metadata | done; recognition quality is the limit |
| Prüfen | field confirmations, corrections via extraction fields, real page with value outlined | done |
| Duplikate | duplicate sets archive/dismiss | done |
| Schemas | extraction-schemas (create, draft autosave, labels, publish, versions), JSON import/export, from examples (fields found in chosen docs) | done; schema test runs and quality metrics need an API |
| Datenansichten | schema data (current/published), publish rows, revisions, CSV | done |
| Labels, Connectoren, Einstellungen | tags, connectors catalog/installations, settings, admin users | done; connector setup and account security still link to the old app |
| Automationen | — | removed until a rules backend exists |
| Suche (Ctrl K) | hybrid search API | done; question answering removed until an extractive QA API exists |

API extensions in this rebuild: block corrections (headings, text blocks, images as versioned
regions, migration `DocumentRegionBlocks20261215120000`), explicit table grid lines (`set_grid`),
and a fix: removing a field/table region left it active.

Open before the switch: connector setup forms, account security (password, passkeys, 2FA),
schema test runs + quality metrics (API), extractive QA (API), page rotation applied by the
worker, e2e suite against web-next, then swap the image and delete `apps/web`.

Recognition gaps seen live (ML work, not UI): few fields extracted (vendor often wrong), invoice
line items not detected as a table in the layout IR, grid inference over-segments columns
(3×10 instead of 3×5 on a simple invoice), a dash lost between two dates in cell text.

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
