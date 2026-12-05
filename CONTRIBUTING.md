# Contributing to Docuvate

Thank you for helping improve Docuvate. This guide covers local setup, quality checks, and how we review changes.

## Before you start

- Read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- For security issues, follow [SECURITY.md](SECURITY.md) (no public issues).
- Search existing [issues](https://github.com/Docuvate/docuvate/issues) to avoid duplicate work.

## Development setup

1. Install [asdf](https://asdf-vm.com/) and the plugins you need, then from the repo root:

   ```bash
   asdf plugin add nodejs https://github.com/asdf-vm/asdf-nodejs.git
   asdf plugin add pnpm https://github.com/jonathanmorley/asdf-pnpm.git
   asdf plugin add python https://github.com/asdf-community/asdf-python.git
   asdf plugin add uv https://github.com/asdf-community/asdf-uv.git
   asdf install
   ```

   You also need **Docker** for integration tests and Compose.

2. Clone the repository and copy environment defaults:

   ```bash
   cp .env.example .env
   pnpm install
   ```

3. Start infrastructure and apps (see [README.md](README.md#quickstart) Quickstart), or run services individually as documented in `apps/worker/README.md`.

## Local CI (same jobs as GitHub Actions)

CI is defined in [.github/workflows/ci.yml](.github/workflows/ci.yml). Run the equivalent steps locally; see [docs/local-ci.md](docs/local-ci.md).

Core commands from the `lint-test` job include:

```bash
pnpm --filter @docuvate/tokens build && pnpm --filter @docuvate/tokens test
pnpm openapi:check && pnpm sdk:check
pnpm --filter @docuvate/api typecheck && pnpm --filter @docuvate/web typecheck
pnpm --filter @docuvate/web lint
pnpm --filter @docuvate/api test && pnpm --filter @docuvate/web test
pnpm format:check
cd apps/worker && uv venv .venv && uv pip install -e ".[dev]" && .venv/bin/ruff check src && .venv/bin/pyright && .venv/bin/mypy
```

### Disposable CI or container hosts

If Docker Compose smoke tests fail because containers cannot reach each other (for example `minio-init` or API to Postgres timeouts), the host may have `iptables` **FORWARD DROP**. **Do not change firewall policy on your workstation.**

On **disposable CI or container hosts only**, after `dockerd` is running, you may opt in to [`scripts/ci/docker-setup.sh`](scripts/ci/docker-setup.sh):

```bash
DOCUVATE_CI_DOCKER_SETUP=1 sudo -E scripts/ci/docker-setup.sh
```

That script refuses to run unless `DOCUVATE_CI_DOCKER_SETUP=1` is set. It is **not** for Mac, Linux desktops, or production servers.

## Architecture rules

- Dependency direction: adapters → application → domain.
- Domain code must not import NestJS, Fastify, better-auth, OpenTelemetry, React, MinIO, or Valkey clients.
- See [docs/architecture.md](docs/architecture.md), [AGENTS.md](AGENTS.md), and [AI_HELPERS.md](AI_HELPERS.md) (coding-agent CLIs and skills).

## Commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`, …).
- Keep PRs focused; include screenshots for UI changes.
- Fill out the pull request template checklist, including a local CI run against `ci.yml`.

## Contributor License Agreement

You must sign the [Contributor License Agreement (CLA)](CLA.md) before we can merge your pull request.
The CLA Assistant bot will comment on your PR with a link to sign electronically.

The CLA grants Thomas Faust the rights to license your contributions under the Community Edition
[Sustainable Use License](./LICENSE), under commercial licenses used for separate Enterprise
products, and under permissive licenses (such as MIT) for SDK packages. If your employer requires a corporate agreement,
open a [GitHub issue](https://github.com/Docuvate/docuvate/issues) before large contributions.

## Secret scanning

Run gitleaks before pushing when working with credentials or fixtures:

```bash
gitleaks detect --config .gitleaks.toml --no-git --source .
```

README logo and preview tooling: [docs/readme-assets.md](docs/readme-assets.md).

Optional: install [lefthook](https://github.com/evilmartians/lefthook) and enable the sample hook in `.lefthook.yml` if your team uses it locally.
