# Web app rebuild ("web-next")

Decision (Thomas, 15.12.2026): rebuild the web app from scratch as the "Docuvate Next" prototype
(claude.ai artifact YZaw7QA887W4aP2pYy4jpT), 1:1, with the Docuvate logo and mascots. Only the web
app is rebuilt; API, worker/ML, database, auth and tenant isolation stay. app.docuvate.de switches
when the prototype is implemented; then `apps/web` is deleted and `apps/web-next` takes its place
(image, nginx config, homelab manifests).

## State
- `apps/web-next`: Vite + React 18 + htm, the prototype's code and CSS ported verbatim
  (`src/main.js`, `src/styles.css`), lucide icons from npm, Docuvate logo, mascot in empty states.
  Renders identical to the prototype (screenshots compared). All data is still the prototype's
  sample workspace.
- Step 1 (partly): sign-in screen with logo and mascot (Better Auth email/password), session gate,
  401 from any API call returns to sign-in, account menu with sign-out, initials from the user.
  `src/api/client.js` (same-origin `/api/v1`, cookie) and `src/api/session.js`. Tested against a
  mocked auth API (wrong password message, sign-in, sign-out). Open: passkey sign-in, workspace
  switcher with the user's tenants.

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
