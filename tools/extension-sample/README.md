# Extension sample

A minimal extension that uses every extension hook of Docuvate. It exists so CI proves the
hooks keep working; it is not shipped. See [docs/extensions.md](../../docs/extensions.md).

| Part   | File                  | What it adds                                              |
| ------ | --------------------- | --------------------------------------------------------- |
| API    | `api/src/index.ts`    | `/extension-sample/ping`, `/extension-sample/notes/count` |
| DB     | `api/src/migrations/` | table `extension_sample_notes`                            |
| Web    | `web/index.tsx`       | page, header entry, settings tab, document panel          |
| Worker | `worker/`             | `/v1/extension-sample/ping` via `docuvate.worker`         |

```bash
# Everything CI checks (set DATABASE_URL to an empty database to include migrations)
bash tools/extension-sample/scripts/check.sh

# Run the API with the sample
pnpm --filter @docuvate/api build && pnpm --filter @docuvate/extension-sample build
DOCUVATE_EXTENSION_PATH=$PWD/tools/extension-sample/api/dist/index.js pnpm --filter @docuvate/api start

# Build the web app with the sample
DOCUVATE_WEB_EXTENSION=$PWD/tools/extension-sample/web/index.tsx pnpm --filter @docuvate/web build
```
