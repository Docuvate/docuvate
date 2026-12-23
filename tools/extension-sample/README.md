# Extension sample

A minimal extension that uses the API, database and worker hooks of Docuvate. It exists so CI proves the
hooks keep working; it is not shipped. See [docs/extensions.md](../../docs/extensions.md).

| Part   | File                  | What it adds                                              |
| ------ | --------------------- | --------------------------------------------------------- |
| API    | `api/src/index.ts`    | `/extension-sample/ping`, `/extension-sample/notes/count` |
| DB     | `api/src/migrations/` | table `extension_sample_notes`                            |
| Worker | `worker/`             | `/v1/extension-sample/ping` via `docuvate.worker`         |

```bash
# Everything CI checks (set DATABASE_URL to an empty database to include migrations)
bash tools/extension-sample/scripts/check.sh

# Run the API with the sample
pnpm --filter @docuvate/api build && pnpm --filter @docuvate/extension-sample build
DOCUVATE_EXTENSION_PATH=$PWD/tools/extension-sample/api/dist/index.js pnpm --filter @docuvate/api start
```
