# Agents

Guidance for AI coding agents working in this repository.

## Read first

- Architecture and dependency direction: [docs/architecture.md](docs/architecture.md)
- Contributing and local setup: [CONTRIBUTING.md](CONTRIBUTING.md)
- AI coding helpers (CLIs, skills, version pins): [AI_HELPERS.md](AI_HELPERS.md)
- Product / shipped ML models (not coding helpers): [docs/ai-models.md](docs/ai-models.md)

## Hard rules

- Dependency direction: adapters → application → domain.
- Domain code must not import NestJS, Fastify, better-auth, OpenTelemetry, React, MinIO, or Valkey clients.
- Prefer existing patterns in the touched package; keep diffs focused.
- Runtime and helper versions are pinned in [`.tool-versions`](.tool-versions). Do not invent parallel pin files.

## Quality helpers

When asked to improve codebase health or run a cleanup loop, follow [AI_HELPERS.md](AI_HELPERS.md) (desloppify and related tools). For ordinary feature or bug work, use the project’s existing lint/test commands from `package.json` and `CONTRIBUTING.md`.
