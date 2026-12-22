# Extensions

Commercial or private features plug into Docuvate without changing the core. The core never
imports an extension, runs unchanged when none is configured, and offers four hooks:

| Part     | Hook                                  | Configured by                           |
| -------- | ------------------------------------- | --------------------------------------- |
| API      | Nest modules                          | `DOCUVATE_EXTENSION_PATH` (runtime)     |
| Database | TypeORM migrations, own history table | the same entry's `migrations` export    |
| Web      | routes, nav, settings tabs, panels    | `DOCUVATE_WEB_EXTENSION` (build time)   |
| Worker   | FastAPI registration callables        | Python entry points (`docuvate.worker`) |

[`tools/extension-sample`](../tools/extension-sample) uses every hook, and CI runs its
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
- `@docuvate/web/extension`: the `WebExtension` types, `SettingsSectionLayout`, `Button`,
  `Card`, `apiRequest` (session cookie and the app's error handling) and
  `formatUserFacingError`.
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
- `addInvitationAcceptedHook(({ client, invitationId, userId }) => ...)` runs inside the
  transaction that creates the user from an invitation; throw to roll it back.

`deliverUserInvitation`, `PgUserInvitationRepository` and `createUserInvitationMailer` are exported
so an extension can create invitations and attach its own data to the invitation id.

## Web (web-next)

`apps/web-next` loads an optional ES module `ext/web-next.js` from its own origin. Without it nothing
changes. The module exports `settingsSections` (`{ id, label, icon, scope: 'all' | 'admin',
mount(container, ctx) -> cleanup }`) and optionally `workspaceLabel(ctx)`; `ctx` is
`{ api, toast, user, errorText }`. Sections draw into their own container, so the extension does not need the
app's React.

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

## Web

The web extension is built into the bundle. `DOCUVATE_WEB_EXTENSION` is the absolute path
to a module that default-exports a `WebExtension`; Vite resolves `@docuvate/web-extension`
to it (Community Edition: an empty extension).

```tsx
import { type WebExtension } from '@docuvate/web/extension';
import { MessageSquare } from 'lucide-react';

const extension: WebExtension = {
  routes: [{ path: '/chat', element: <ChatPage /> }],
  navItems: [{ to: '/chat', labelKey: 'chat.nav', icon: MessageSquare }],
  settingsTabs: [{ to: '/settings/chat', labelKey: 'chat.settingsTab' }],
  documentPanels: [
    {
      id: 'chat',
      labelKey: 'chat.panel',
      render: ({ document }) => <DocumentChat document={document} />,
    },
  ],
  translations: { de: { chat: { nav: 'Chat' } }, en: { chat: { nav: 'Chat' } } },
};
export default extension;
```

| Field            | Where it appears                                               |
| ---------------- | -------------------------------------------------------------- |
| `routes`         | behind sign-in, inside the app shell                           |
| `navItems`       | global header and narrow-screen drawer, after the core areas   |
| `settingsTabs`   | settings tabs, after the core tabs (pair each with a route)    |
| `documentPanels` | inspector tabs on the document page; deep link `?tab=ext:<id>` |
| `translations`   | merged into i18next; core keys win, so prefix your keys        |

```bash
DOCUVATE_WEB_EXTENSION=/abs/ext/web/index.tsx pnpm --filter @docuvate/web build
```

Vite deduplicates React, the router, i18next and React Query, so an extension outside this
workspace folder still shares one copy with the app. To type-check the extension, extend
`apps/web/tsconfig.json` and map `@docuvate/web-extension` to your entry
(see `tools/extension-sample/web/tsconfig.json`).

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
