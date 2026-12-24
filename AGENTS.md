# Docuvate: notes for coding agents

Self-hosted, CPU-only document management and extraction. Keep it that way: no GPU, no external
inference service, no LLM in the core.

## Where things are

- `apps/web-next/src` – the web app at `/` (plain JS, React + htm). `app.js` holds session and
  actions, `screens/` one module per page, `state/`, `lib/`, `components/`.
- `apps/api/src/modules/<feature>` – NestJS API (business logic, authorization).
- `apps/worker/src` – Python OCR, layout and ML pipeline.
- `apps/storybook` – design system: tokens, themes and the web app's components. New or changed
  components get a story here.
- `packages/contracts` – shared types; `packages/sdk-*` and `openapi/` are generated.
- `docs/adr/` – decisions. `docs/web-next.md`, `docs/next-prototype-parity.md` – web state.

Search first and read only the files you need.

## Checks (run the ones for what you touched)

- Web: `pnpm --filter @docuvate/web-next lint`, `... test`, `... build`
- Design: `pnpm --filter @docuvate/tokens test`, `pnpm --filter @docuvate/storybook build`,
  `... test:browser`
- API: in `apps/api`: `npx tsc -p tsconfig.json --noEmit`, `npx vitest run -c vitest.config.ts`,
  `pnpm --filter @docuvate/api lint`
- Worker: in `apps/worker`: `.venv/bin/ruff check src`, `.venv/bin/mypy src`, `.venv/bin/pytest`
- Contract or endpoint changed: `pnpm openapi:export`, `pnpm --filter @docuvate/sdk codegen`
- Repo: `pnpm lint:dead-code`, `pnpm lint:deps`

User-facing changes count as done only after trying them in a browser.

## Write less

Before adding code: is it needed? Does it already exist here? Does the platform or an installed
dependency do it? Otherwise write the smallest correct version, and cover branching, parsing, money
and permission logic with a test. Never trim validation, authorization, error handling or
accessibility.

## Invariants

- Manual corrections win. Reprocessing never overwrites confirmed or hand-edited values or geometry.
- Published revisions are immutable.
- No tenant or user sees another's data.
- Recognition uses learned or format-level methods, not per-document keywords or regexes.
- Extend the API instead of mocking missing data.
- Web: path routes (no `#`), German UI text, no placeholder controls.
- Account administration belongs to the hosted edition's repository, not here.
- Every new source file needs the SPDX header.

## Continuing later

Record open work in the matching file under `docs/`, not only in the chat.
