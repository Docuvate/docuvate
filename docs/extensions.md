# Extensions

Commercial or private features plug into Docuvate without changing the core. The core never
imports an extension, runs unchanged when none is configured, and offers four hooks:

| Part     | Hook                                  | Configured by                           |
| -------- | ------------------------------------- | --------------------------------------- |
| API      | Nest modules                          | `DOCUVATE_EXTENSION_PATH` (runtime)     |
| Database | TypeORM migrations, own history table | the same entry's `migrations` export    |
| Web      | settings sections, workspace label    | `ext/web-next.js` in the web image      |
| Worker   | FastAPI registration callables        | Python entry points (`docuvate.worker`) |

[`tools/extension-sample`](../tools/extension-sample) uses the API, database and worker hooks, and CI runs its
check (`tools/extension-sample/scripts/check.sh`) on every change. Copy it to start an
extension.

## Import surface

Extensions import core code only through these entry points. Everything else is internal and
may change without notice. Additions are fine; renames and removals need a matching extension
update.

- `@docuvate/api/extension`: `AuthGuard`, `AdminGuard`, `Public`, `Session`, `AuthSubject`,
  authorization types, all domain port tokens and interfaces (`shared/domain/ports.ts`, among them
  `FIELD_MODEL_TRIAL_PORT` for comparing schema-field models, ADR 025),
  `PG_POOL`, the OpenAPI decorators, and the migration types. The API build emits its
  declarations (`apps/api/dist/extension/index.d.ts`); build the API once before
  type-checking an extension.
- `@docuvate/contracts` for shared DTOs, as in the core.

If an extension needs more, add it to one of these files in a core change first.

## API

`DOCUVATE_EXTENSION_PATH` is the absolute path to a CommonJS entry file (or a package
directory). Its exports are Nest modules, plus reserved names:

| Export       | Meaning                                                  |
| ------------ | -------------------------------------------------------- |
| any name     | Nest module class or dynamic module, imported by the API |
| `migrations` | array of TypeORM migration classes (see below)           |

```ts
// index.ts of the extension, compiled to CommonJS
export { ChatModule } from './chat/chat.module';
export { migrations } from './migrations';
```

`DOCUVATE_EXTENSION_MODULES` optionally selects a comma-separated subset of the modules.
Startup fails on a missing path, an unknown module name or an entry without exports, so an
instance never runs silently without an expected extension.

The extension must resolve `@nestjs/*`, `typeorm` and `@docuvate/api` to the same files as
the API; otherwise dependency injection sees two frameworks and core tokens differ. Declare
them as peer dependencies and bundle only your own third-party dependencies. In the API
image, put the extension below `/app/apps/api/extensions/<name>`.

Extensions run with full API privileges: load only code you trust.

## Scoping and invitations (API)

Two seams let an extension change whose data a request works on, without the core knowing the
concept (for example teams or workspaces). Both are on `AuthExtensionHooks`, which an extension
module gets by injection and configures in `onModuleInit`:

- `setSessionScopeResolver({ resolve(userId) })` returns `{ scopeId, role }` for people who work
  on someone else's data, or `null`. The auth guard then sets `session.user.id` to `scopeId`, so
  every owner-scoped query follows, and keeps the signed-in person in `session.user.actorId`
  (`actorIdOf(session)`). Use the actor for identity checks, the scope for data.
  `owner: true` says that the person owns the scope although it does not carry their id: the export
  of their own data then contains it.
  An optional `database: { role, settings }` runs every query of the request with that PostgreSQL role
  and those settings, so row-level security can narrow the data further; `app.writes` is `on` for
  requests that change something. Outside a request use `runWithDatabaseSession(session, run)`.
  Automations run as the person who last changed or switched them on.
  Without `database`, a request runs with `app.tenant_id` set to the scope, and `documents`, `folders`,
  `tags` and what belongs to a document show only that tenant's rows. Routes with `AdminGuard`, service
  keys and background work see all of them. For the role `docuvate_rls_enforcer` an extension brings its
  own policies for `documents` and `folders`; without them it sees none.
- `addInvitationAcceptedHook(({ client, invitationId, userId }) => ...)` runs inside the
  transaction that creates the user from an invitation; throw to roll it back.

`deliverUserInvitation`, `PgUserInvitationRepository` and `createUserInvitationMailer` are exported
so an extension can create invitations and attach its own data to the invitation id.

## Asking for the password again (API)

Import `AccountModule` and inject `OwnerConfirmation`: `assert(session, { password })` refuses access
tokens and service keys, limits the attempts and compares the password (people without one repeat
their address as `email`). It returns the id of the person.

## Refusing a deletion (API)

`DeletionExtensionHooks` (by injection, configured in `onModuleInit`) offers
`addBeforeDeletionHook((target) => ...)`. The hook runs before the first change when documents or a
schema are deleted through the app, the API or an automation; `target` is
`{ kind: 'documents', userId, documentIds }`, `{ kind: 'schema', userId, schemaId }` or
`{ kind: 'folder', userId, folderId }`. Throw an
`HttpException` whose message is an error key to refuse. Deleting a schema removes its published
revisions. `deleteUserAccount(pool, storage, userId, before?)` does not run these hooks; `before`
runs first in its transaction and may throw.

`withTenantPgClient` reads tables with row-level security. `objectStorageBucket()` returns the S3
client and the bucket of the instance; in a bucket with versions the core deletes every version.

## Refusing or pausing new documents (API)

`IntakeExtensionHooks.register({ paused, reserve })` (by injection, in `onModuleInit`) covers every way a
document gets in:

- `reserve({ userId, connected })` runs before a document is stored. Throw an `HttpException` whose
  message is an error key to refuse it; status 402 also reaches the web hook `refused`. The function it
  returns runs when storing fails afterwards. `connected` is true for documents from mailboxes,
  scanners, servers and imports.
- `paused(userId)` returns an error key while connected sources have to wait, otherwise `null`. The
  connection, its position and the files at the source stay, the app shows the text of the key at the
  connection, and the source goes on by itself afterwards. A scanner that sends by SFTP is turned away
  when it signs in, so it reports the problem. An import from Paperless-ngx ends and can be started again.

## Automations (API)

`AutomationExtensionHooks.register({ events, actions, tasks, templates })` adds to the automations:

- `events`: `{ id: 'x:…', name, dates(userId, documentIds) }`, a day per document on which it happens.
  A person can add a number of days. Only automations that wait for such events may delete without asking.
- `actions`: `{ id: 'x:…', name, valueType, run({ userId, documentId, value, automationName }) }`;
  `run` returns one line for the history.
  `fields(userId)` lists what a person also chooses for the action (`{ key, name, required, options }`);
  `run` gets the chosen ids in `options`.
- `tasks`: `{ list(userId, actorId, locale), answer({ userId, actorId, taskId, answer, note }) }`, the
  extension's own tasks (`OpenTaskDto` with `kind: 'extension'`) among all others. An answer with
  `note: true` asks for a reason.
- `templates`: `AutomationTemplate` entries for the marketplace of the app. They are not on the public list.

## Web

`apps/web-next` loads an optional ES module `ext/web-next.js` from its own origin. Without it nothing
changes. The module exports `settingsSections` (`{ id, label, icon, scope: 'all' | 'admin',
mount(container, ctx) -> cleanup, available?(ctx) -> Promise<boolean> }`; a section that is not
available stays out of the menu) and optionally `versions(ctx) -> Promise<[{ label, version, revision }]>`
(its lines on the administration page “Version und Hardware”; the last one also stands in the corner of the settings), `workspaceLabel(ctx)`, `errorTexts` (`{ key: text }`
for the error keys of its API) and `startPage(ctx) -> Promise<mount | null>`, a
page in front of the app whose `mount` also gets `close()` and `signOut()`; `ctx` is
`{ api, toast, ask, user, errorText, nav, select, number, date, toggle }`; `nav(path)` opens a page of the app; `select({ 'aria-label', value, set, options })`,
`number({ label, value, set, min, max, unit, unlimited })`, `date({ label, value, commit })` (days as
`2026-12-31`, reported once they are complete) and `toggle({ label, on, set })` return an element
with the app's dropdown, number field, date field and switch, which shows the change itself and reports it to `set`. Sections draw into their own container, so the extension does not need the
app's React.

`refused(error, ctx)` is called when a request answers 402; `error.key` says why.
`step(name)` is called when the sign-up form is shown (`signup_view`) and when it was sent
(`signup_done`), so an extension can count them. The module is therefore loaded before sign-in too.

`connectorNotice(ctx) -> Promise<{ text, action, open(), locked } | null>` puts a notice with a button on the
page of the connectors. When it is `locked`, `open` also runs instead of the set-up of a new connection. The
API still decides.

`documentSections` and `schemaSections` have the same shape without `scope`. They appear as
sections in the panel of a document, where a `<dl class="kv props">` lines up with the other rows, and as tabs of a schema, and their `ctx` also has `documentId` or
`schemaId`; for a document `available` gets it too, so a section can stay out where it has nothing
to say, and `refresh()` asks for the open tasks again. `pages` (`{ id, label, icon, words?, mount, available? }`) are pages of their own at
`/<id>`, with an entry in the menu and in the search, which also finds them by `words`; an `id` the
app uses itself has no effect. `beforeDelete(documentIds, { api }) -> Promise<string | null>` returns a sentence when the
documents cannot be deleted; the app shows it instead of asking. The API still decides.

`folderSections` (with an `icon`) become entries in the menu of a folder and open in a dialog; their
`ctx` also has `folderId` and `close()`. `rights({ api })` says what this person may do:
`{ folders: { [id]: { level, restricted } }, documents: { [id]: level }, may, top }` with 1 see, 2 edit,
3 manage, or `null` for everything. `may` lists what the person may do at all, as `<area>.<action>`
(`documents`, `folders`, `labels`, `schemas`, `automations`, `agents`, `connectors`, `keys`; `read`,
`create`, `edit`, `delete`, for documents also `publish` and `export`); without it everything is
possible. `top` is the level where no folder is; new folders there need 2. A page nobody may read leaves the menu, and
the app works without data the API refuses with 403. The app then hides what would be refused, asks nothing about
documents that are only seen, and marks restricted folders. The API still decides.

### Administration at its own address

`DOCUVATE_ADMIN_ORIGIN=https://admin.example.com` (API) moves the rights of administrators to that address.
There a deployment serves an app of its own that passes `/api` on to the same API and keeps the `Host`
header. At the address of the app administrators then count as members: the area disappears and its API
routes answer 403. Sign-in, cookies and content policy of the two are separate. Passkeys belong to the
address of the app and do not work at the other one; a password with a second factor does.
Without the variable nothing changes, and the administration stays part of the app.

Such an app imports what it needs from `apps/web-next/src/administration.js` and the style sheets from
`apps/web-next/src/styles.js`; `ADMIN_PAGES` lists the pages of the core. Sections with `scope: 'admin'`
are the ones an extension adds.

## Database migrations

Classes in the `migrations` export run after the core migrations, in array order, whenever
the migrate job runs (`pnpm db:migrate`, the Compose `migrate` service, the Kubernetes
migrate job). They are recorded in `extension_migrations`, apart from the core history in
`migrations`, so the two sets never collide. `/health/ready` reports pending extension
migrations like core ones.

- Each class name ends in a 14-digit timestamp, like core migrations.
- Extension tables may reference core tables. Core tables never reference extension tables.
- Inspect or revert extension migrations with the extension data source:

  ```bash
  DOCUVATE_EXTENSION_PATH=/abs/ext/index.js \
  TYPEORM_DATA_SOURCE=apps/api/dist/shared/infrastructure/database/extension-data-source.js \
    pnpm db:revert
  ```

## Worker

Install a Python package with an entry point in the `docuvate.worker` group next to the
worker. The target is called once with the FastAPI app at startup:

```toml
[project.entry-points."docuvate.worker"]
chat = "docuvate_ee_worker.chat:register"
```

```python
def register(app: FastAPI) -> None:
    app.include_router(router)
```

`DOCUVATE_WORKER_EXTENSIONS` optionally selects a comma-separated subset by entry point
name. A missing selected extension or a target that is not callable stops startup.

## Developing an extension in another repository

Keep this repository as a Git submodule (for example `core/`) pinned to a commit on `main`,
and never edit files inside it there. List `core/apps/*`, `core/packages/*` and your own
packages in the outer `pnpm-workspace.yaml`, so one `pnpm install` links everything. When the
extension needs a new hook or a core fix, change this repository first, then move the
submodule to the merge commit.
