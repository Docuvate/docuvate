# AI helpers

Catalog of **AI coding helpers** and **agent-facing quality tools** used in this repository.

Product ML models (OCR, DocAI, embeddings) live in [docs/ai-models.md](docs/ai-models.md) — not here.

## Version pins (`.tool-versions`)

Runtime tools use normal asdf lines (`nodejs`, `pnpm`, …). Optional AI CLIs that are not required asdf plugins are pinned as comments:

```text
# docuvate:ai-helper:<name>=<version>
```

Parsed by [`scripts/ci/tool-versions.mjs`](scripts/ci/tool-versions.mjs) into `aiHelpers`. Do **not** add optional helpers as real asdf lines unless every contributor and CI has the matching plugin — that breaks `asdf install`.

Other quality tools are pinned where they already live (`package.json`, `apps/worker/pyproject.toml`, `scripts/ci/gitleaks-scan.sh`, `scripts/doctors.sh`). Prefer those sources of truth over inventing parallel pins.

| Pin key | Meaning |
| ------- | ------- |
| `desloppify` | PyPI package version (`uv tool install` / `pip install`) |
| `desloppify:skill` | Installed skill/rule document version (`desloppify update-skill`) |
| `cursor-agent` | Cursor Agent CLI build id |

## Catalog — AI helpers

| Helper | Role | Install / location | Version |
| ------ | ---- | ------------------ | ------- |
| [desloppify](https://github.com/peteromallet/desloppify) | Agent harness: mechanical + LLM codebase health score, prioritized fix loop | CLI via uv/pip; Cursor rule at [`.cursor/rules/desloppify.md`](.cursor/rules/desloppify.md) | `.tool-versions` `ai-helper:desloppify` / `desloppify:skill` |
| [cursor-agent](https://cursor.com/docs/cli/overview) | Cursor Agent CLI for terminal/agent workflows | Optional asdf plugin [icholy/asdf-cursor-agent](https://github.com/icholy/asdf-cursor-agent), or Cursor’s installer | `.tool-versions` `ai-helper:cursor-agent` |
| Cursor Team Kit `deslop` | Light diff cleanup of AI slop (comments, `any`, nesting) | Cursor plugin skill (not vendored in-repo) | IDE plugin |

## Catalog — repo quality tools (agents use these)

| Tool | Role | How to run | Version source |
| ---- | ---- | ---------- | -------------- |
| [knip](https://github.com/webpro/knip) | Dead / unused exports and deps (TS) | `pnpm lint:dead-code` ([knip.json](knip.json)) | `package.json` `knip` (^5.88.1) |
| [jscpd](https://github.com/kucherenko/jscpd) | Copy-paste duplication | `pnpm lint:duplication` ([.jscpd.json](.jscpd.json)) | `package.json` `jscpd` (^4.3.0) |
| [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) | Import / architecture edges | `pnpm lint:deps` ([.dependency-cruiser.cjs](.dependency-cruiser.cjs)) | `package.json` `dependency-cruiser` (^17.4.3) |
| Arch bundle | deps + knip + jscpd | `pnpm lint:arch` | — |
| [gitleaks](https://github.com/gitleaks/gitleaks) | Secret scanning | `gitleaks detect --config .gitleaks.toml --no-git --source .` or CI [`scripts/ci/gitleaks-scan.sh`](scripts/ci/gitleaks-scan.sh); optional pre-commit ([.pre-commit-config.yaml](.pre-commit-config.yaml)) | **8.24.3** (CI script + pre-commit `rev`) |
| [prettier](https://prettier.io/) | Format JS/TS/MD/JSON | `pnpm format` / `pnpm format:check` | `package.json` `prettier` (^3.3.0) |
| [ruff](https://docs.astral.sh/ruff/) | Python lint/format (worker) | `cd apps/worker && .venv/bin/ruff check src` | `apps/worker/pyproject.toml` `ruff==0.16.10` |
| [pyright](https://github.com/microsoft/pyright) | Python types (worker) | `cd apps/worker && .venv/bin/pyright` | `apps/worker/pyproject.toml` `pyright==1.1.396` |
| [mypy](https://mypy-lang.org/) | Python types (worker) | `cd apps/worker && .venv/bin/mypy` | `apps/worker/pyproject.toml` `mypy==1.14.1` |
| nestjs-doctor | NestJS health score (API) | `pnpm doctors` → `nestjs-doctor@0.9.10` | [`scripts/doctors.sh`](scripts/doctors.sh) / [doctor-baseline.json](docs/testing/doctor-baseline.json) |
| react-doctor | React health score (web) | `pnpm doctors` → `react-doctor@0.9.17` | same |
| fastapi-doctor | FastAPI health score (worker) | `pnpm doctors` → `fastapi-doctor==0.12.0` | same |
| OpenAPI / SDK gate | Contracts drift | `pnpm openapi:check` / `pnpm sdk:check` | codegen scripts |
| Playwright | E2E / UX metrics | `pnpm test:e2e`, `pnpm ux:metrics` | `.tool-versions` `docuvate:tool:playwright` |
| Puppeteer / mermaid-cli / typst | Docs / diagram / PDF tooling in CI | see CI scripts | `.tool-versions` `docuvate:tool:*` |

## Install (AI CLIs)

```bash
# From repo root — versions must match .tool-versions ai-helper pins
DESLOPPIFY_VER="$(awk -F= '/^# docuvate:ai-helper:desloppify=/{print $2; exit}' .tool-versions)"
uv tool install "desloppify[full]==${DESLOPPIFY_VER}"
desloppify update-skill cursor   # refreshes .cursor/rules/desloppify.md

# Optional Cursor Agent CLI (asdf)
# asdf plugin add cursor-agent https://github.com/icholy/asdf-cursor-agent
# CURSOR_AGENT_VER="$(awk -F= '/^# docuvate:ai-helper:cursor-agent=/{print $2; exit}' .tool-versions)"
# asdf install cursor-agent "${CURSOR_AGENT_VER}"
```

Repo quality tools above come with `pnpm install` / worker `uv` env / CI scripts — no separate AI-helper install.

Add `.desloppify/` to gitignore (already done here). That directory is local scan state and must not be committed.

## Monorepo usage (desloppify)

Scan coherent projects separately — do not mix TypeScript apps and the Python worker in one scan path:

```bash
desloppify --lang typescript scan --path ./apps/api
desloppify --lang typescript scan --path ./apps/web
desloppify --lang python scan --path ./apps/worker
desloppify next
```

Exclude vendor, build, generated, and worktree paths with `desloppify exclude <path>` before the first scan when needed.

## How to add a helper (checklist)

1. **AI CLI / skill:** pin in [`.tool-versions`](.tool-versions) as `# docuvate:ai-helper:<name>=…`, add a row under **Catalog — AI helpers**, commit any project-local rule under `.cursor/rules/`.
2. **Repo quality tool:** pin in its existing source (`package.json`, pyproject, CI script); add a row under **Catalog — repo quality tools** with the run command and version source.
3. Keep CI free of optional asdf plugins unless CI also installs them.
4. If the helper writes local state, gitignore that directory.

## Agent entrypoint

See [AGENTS.md](AGENTS.md) for architecture rules and where agents should look first.
