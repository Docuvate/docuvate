# Web app rebuild ("web-next")

Decision (Thomas, 15.12.2026): rebuild the web app from scratch as the "Docuvate Next" prototype
(claude.ai artifact YZaw7QA887W4aP2pYy4jpT), 1:1, with the Docuvate logo and mascots. Only the web
app is rebuilt; API, worker/ML, database, auth and tenant isolation stay. The previous app (`apps/web`, `/classic/`) was removed on 23.12.2026.

## State (22.12.2026)

web-next owns `/` with path routes (`/documents`, `/doc/<id>`, `/settings/<area>`; old `#` links are
converted on load, `/inbox`, `/review` and `/duplicates` lead to `/tasks`). Addresses of the
previous app redirect here; nginx routing lives in `apps/web-next/nginx-routes.conf`, included by every server
config (image, Helm, Kustomize).

Two goals decide what the app shows first: a person's documents are represented correctly, and
automations and agents take over recurring work.

| Area         | What it does                                                                                                                                                                                                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Übersicht    | all schemas on one time axis, tasks, next dates, spending; first set-up of an empty archive                                                                                                                                                                                         |
| Dokumente    | the same documents as list, folder columns, data table (with revisions) and calendar; the view chosen last is kept per person (`documentsView` in `/settings`) and opens from the menu and the editor                                                                               |
| Aufgaben     | one queue: questions of automations, results of agents, unreadable files, duplicates, unknown kinds, single values                                                                                                                                                                  |
| Automationen | list, page with parameters and history, builder with preview, ready-made ones; rules shared with the API (`@docuvate/contracts`, ADR 015)                                                                                                                                           |
| Agenten      | the person's own programs over MCP, each with key, rights and scope (`docs/mcp.md`)                                                                                                                                                                                                 |
| Struktur     | schemas, labels and connectors, each with a search and as cards or list, connectors also by direction (kept per person: `labelsView`, `schemasView`, `connectorsView`, `connectorSides` in `/settings`); marketplace (a rejected submission shows its reason and can be sent again) |
| Editor       | ribbon with Start, Felder, Tabellen, Struktur (below); typed values are checked before they are saved                                                                                                                                                                               |

Code: `state/model.js` derives everything shown (pure, tested), `state/useWorkspace.js` holds the
workspace and its actions, `components/kit.js` has the shared building blocks, `ui.css` their styles.
`styles.css` still serves the editor, the schema editor, connectors and settings.

### Settings

- What a person sets for themselves comes first; sections of an extension follow under „Arbeitsbereich“. What only operators need (version, hardware) is in the administration.
- Switches and choices are saved at once. Text fields have a save button that is always visible. Changes to the sign-in ask for the password first.
- The edition stands small at the bottom right: the last entry of the extension's `versions`, or the Community Edition without an extension.
- Open: the interface has no English yet, so there is no choice of language. An owner with members cannot hand the workspace over; deleting the account asks to remove the members first.

### Structuring by hand

- **Felder** always shows every field of the schema (`allFields`), also optional ones without a value. A field without a value is armed by choosing it: the next word clicked or area drawn belongs to it, then the next empty field follows. Without an armed field a clicked word opens a card that asks for the field, likely ones first.
- What a place reads comes from `GET /documents/:id/layout/tokens` and the box rules of `@docuvate/contracts`, the same the API stores the value with (`editor/marks.js`). A text that does not fit the type of the field is never saved without asking.
- A drawn table is read at once; its inner lines can be dragged. The API re-reads the cells and keeps those edited by hand.
- Each tab shows the markings it works on: the fields, on **Tabellen** the tables, on **Struktur** all of them with text blocks in the background.

### One thing at a time

- A document opens for reading, with the tools only after "Bearbeiten". The outline is closed until someone opens it.
- Everything still open stands in one list, "Zu prüfen" (`editor/review.js` `openRows`, `screens/editor/Review.js`): suggestions of the model, unsure and missing values. After an answer the next row is up and its place is shown. Each row can also be corrected in place (value, or the place on the page, which opens the tools). There is no button to accept all suggestions, because some of them are wrong.
- With the tools the pane on the right follows the tab: **Start** the document, **Felder** the open values, the others the chosen object.

### Open

- Adding or removing a line of a table reads all its cells again, so cells edited by hand before are lost.
- The document editor and the schema editor use the older building blocks; move them to `kit.js`.
- Ready-made automations come from the marketplace API. A copy belongs to the workspace and remembers its
  template and version (`automations.catalog_id`); a newer version can be taken over, values stay.
  Publishing own ones in the marketplace needs an API.
- Docuvate's own agents need a language model and therefore do not belong here.
- Recognition quality after this change was only tried with a stand-in for the embedding model;
  repeat the check on a machine that can download the real one.

- `tools/readme`, `tools/screenshots`, `tools/ux-metrics` and `scripts/capture-labels-screenshots.mjs`
  still click through the previous app and need new selectors before they are used again.
- The end-to-end suite covers every page, corrections and the search. Marking regions and correcting
  tables in the editor were only covered in the previous app; add them for this one.

## State (25.12.2026): templates for everyday life

- `packages/contracts/src/catalog-everyday-*.ts` hold the schemas and label sets for family, home, car,
  tax office, social security, provision, pets and travel. A label in several sets has one description.
- Open: the guided set-up does not propose the new schemas yet. Its model (`kinds.model.json`) has to be
  trained with pages of these kinds first; until then they are chosen in the marketplace or by hand.

## State (24.12.2026): e-invoices

- Reading: `apps/worker/.../infrastructure/e_invoice` parses CII and UBL (EN 16931) by structure;
  `zugferd1.py` first gives ZUGFeRD 1.0 the element names of today's CII. An XML
  file is analysed on a page view made with Typst; a PDF on its own page. The result is stored in
  `document_e_invoices` and served by `GET /documents/:id/e-invoice`.
- Fields: `recognized-fields/domain/e-invoice-field-value.ts` maps the usual field names to the invoice's
  terms. Confirmed and corrected values stay; fields the invoice does not state are recognized as before.
- Editor: "Rechnungsdaten" (`screens/editor/InvoiceData.js`) next to original and recognized text.
- Check: `documents/domain/e-invoice-check.ts` looks for required details and contradictory amounts and
  tells MINIMUM, BASIC WL and ZUGFeRD 1.0 apart. It runs on reading, so nothing is stored.
- Official rules: `infrastructure/e_invoice/validate.py` runs the XML schema and the compiled Schematron of
  the guideline the invoice names (`rule_sets.py`) in a child process (SaxonC-HE), when the file is read; the
  result is stored with the invoice. The rule files are not in the repository:
  `scripts/ci/install-einvoice-rules.py` fetches them, pinned by checksum (image build and CI; locally set
  `DOCUVATE_E_INVOICE_RULES`). Updating rules means new versions and checksums there and in `rule_sets.py`:
  XRechnung follows the KoSIT release (with its CEN version), ZUGFeRD 2.6 applies to invoices dated from
  04.01.2027, Peppol publishes twice a year. Not validated: ZUGFeRD 1.0, unknown extensions, and invoices
  over 15 MB of XML or 5,000 lines.
  Invoices stored without a result are checked when their data is first opened. Severities follow the
  `customLevel` entries of KoSIT's validator configuration (`rule_sets.py`); compared on 30.12.2026 with
  KoSIT Validator 1.6.3 and configuration 2026-08-31, both gave the same verdict and the same error rules
  on 216 XRechnung files (KoSIT's test suite, public samples and broken variants of them). Repeat the
  comparison when the XRechnung rules are updated.
- Open: files embedded in the XML are only named, not stored; findings show only under "Rechnungsdaten"; PDFs stored before need a new analysis, also those with ZUGFeRD 1.0. The
  website still says "from version 2" (`apps/site`); change it once the worker is rolled out.

## State (23.12.2026): editor and overview after the first feedback

- The outline covers the whole document (`editor/objects.js` `outline`): headings of every page, the
  other objects of the open one. "Seiten" shows real previews, rendered in the browser on demand.
- Every marking, recognized or manual, can be moved and resized at its corners (`dragBox` in
  `editor/geometry.js`). A field's marking stays exactly where it was drawn, also after a new analysis.
  Its value follows the marked words, but stays as it is while those words are the same.
- Every object can be deleted. A deleted recognized object is stored as a region with role `ignore`
  (`block-corrections`, op `dismiss`), so a new analysis does not bring it back.
- Field role `reference` ("Vorgang"): documents with the same contract or order number are one case in
  the overview's timeline (`state/cases.js`). Orders that run across kinds of documents (same reference
  field, two or more schemas) have a lane of their own, „Vorgänge“. Open: use the cases in data views and automations, too.
- An invoice counts in the month it is due, else the month it was issued (`eventDate` in
  `state/cases.js`), else by its document or upload date. Open: part invoices that state a running
  total; sums add the "Gesamtbetrag" and cannot tell it from the amount that is still to be paid.
- `test/styles.test.js` fails when a class in the markup has no style, so lost CSS shows up before a
  release.
- Files can be dropped anywhere on the window (`lib/useFileDrop.js`).
- The guided set-up with the mascot (`screens/setup.js`, rules in `state/setup.js`, API module `setup`)
  opens once per person in front of the app (`user_preferences.setup_seen`), later from the mascot and
  the search. It reads documents, proposes schemas, labels and folders, and can be undone on its last
  page. Documents that are in the inbox already can be used instead of new ones.
  `GET /setup/offer` lets the mascot offer documents without a label: those in the inbox that fit an
  adopted schema (they came in before it), and new kinds that came in at least twice. Nothing is
  assigned before the person agrees, and each document can be moved to another kind, also to an own
  schema, or left in the inbox. Own schemas are not suggested here, and what a person has sorted
  differently is not offered again. The steps at the top lead back and forth without losing choices;
  changes after the last step take back what was created first.
  The kinds are recognized by a small linear model on the stored document vectors
  (`setup/domain/kinds.model.json`); it fits only the encoder it was trained with.
  Open: it learned from short synthetic pages only. A long offer whose terms speak of acceptance and
  warranty is surely, but wrongly, taken for an „Abnahmeprotokoll“ (8 of 8 invented ones), because
  the vector is the mean of all parts of a document. Mixing such terms into the training pages did
  not help; the title and the beginning have to count more.
- „Dokumente zuordnen“ (`/tasks/sort`, `screens/sort.js`, rules in `state/sorting.js`) lists every
  document in the inbox without a label. `GET /setup/unsorted` suggests a schema for each: from the
  documents a person has sorted already, which also works for own schemas, and from the model of the
  set-up. Only sure suggestions are ticked; a guess, or a kind that needs a new schema, is not.
  The limits in `setup/domain/sorting.ts` were measured on synthetic pages only.
- Stored layouts from before this version still contain page backgrounds as tables until the document
  is analysed again.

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
10. Automationen: done (22.12.2026).
11. Switch: done (23.12.2026).
