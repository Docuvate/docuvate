# Design tokens

Docuvate design tokens live in **`packages/tokens`**. They are built with [Style Dictionary](https://styledictionary.com/) from JSON sources under `packages/tokens/tokens/`.

## Outputs

| Output                   | Path                                             | Consumption                                                                      |
| ------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| CSS variables (`--dv-*`) | `packages/tokens/dist/css/tokens.css`            | `@import '@docuvate/tokens/css'` in apps                                         |
| CSS without colours      | `packages/tokens/dist/css/scale.css`             | `@import '@docuvate/tokens/scale.css'` on the website, which has its own palette |
| Alternate themes         | `packages/tokens/dist/css/themes.css`            | `@import '@docuvate/tokens/themes.css'` once an app offers more than two themes  |
| TypeScript constants     | `packages/tokens/dist/js/tokens.js`              | `import { tokens, labelDefaultColor } from '@docuvate/tokens'`                   |
| Token catalog            | `tokenCatalog`, `colorCatalog`, `themeCatalog`   | Storybook, tests                                                                 |
| Flutter / Dart           | `packages/tokens/dist/dart/docuvate_tokens.dart` | Future Flutter SDK                                                               |

## Sources

| File              | Groups                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color.json`      | Themed colour roles (light / dark). Frozen by `governance/color-freeze.json`.                                                                                       |
| `space.json`      | `space` scale, `density` aliases, `control` heights / paddings / touch target, `layout` (page, topbar, sidebar, dialog, readable width, gaps), `grid`, `breakpoint` |
| `typography.json` | Font families, `font.size` scale, weights, line heights, tracking                                                                                                   |
| `type.json`       | Semantic type roles (`display`, `page-title`, `section-title`, `card-title`, `body`, `lead`, `label`, `caption`, `overline`) as aliases                             |
| `radius.json`     | `xs`–`lg` plus aliases `control`, `surface`, `badge`, `chip`                                                                                                        |
| `border.json`     | Border widths and focus-ring width / offsets                                                                                                                        |
| `shadow.json`     | Shadows plus `elevation.0–4` aliases                                                                                                                                |
| `motion.json`     | Durations and easing curves                                                                                                                                         |
| `layer.json`      | `z` stacking layers                                                                                                                                                 |
| `state.json`      | Disabled opacity and hover / pressed / selected mix amounts                                                                                                         |

Aliases use Style Dictionary references (`"{space.md}"`). In CSS they become `var(--dv-space-md)` so the relationship stays visible in devtools; TS and Dart receive the resolved literal.

## Spacing and density

Every padding, margin, gap and inset in app CSS comes from the `space` scale (4px grid: `3xs` 2, `2xs` 4, `xs` 8, `sm` 12, `md` 16, `lg` 24, `xl` 32, `2xl` 48, `3xl` 72). Work surfaces (viewer, structuring workbench, table editor, review) use the `density` aliases so one decision governs them all:

| Token                           | Value                   | Use                                         |
| ------------------------------- | ----------------------- | ------------------------------------------- |
| `--dv-density-panel-inset`      | `space.sm` (12px)       | Padding inside panels, cards and sheets     |
| `--dv-density-group-gap`        | `space.sm` (12px)       | Gap between groups inside one panel         |
| `--dv-density-item-gap`         | `space.xs` (8px)        | Gap between sibling options, buttons, chips |
| `--dv-density-inline-gap`       | `space.2xs` (4px)       | Icon to label inside a control              |
| `--dv-density-row-pad-y` / `-x` | `space.xs` / `space.sm` | Compact list and table rows                 |

Groups inside a panel are separated by a hairline divider, not by nesting more cards. Touch targets stay at `--dv-control-touch-target` below 768px; compact desktop controls use `--dv-control-height-sm`. `em` insets remain allowed only for text-relative decoration (`kbd`, `mark`). Governance requires every `density.*` token to alias `space.*`.

## Themes

Light and dark themes use the **`data-docuvate-theme`** attribute on `<html>` (`light` | `dark`). Color tokens are theme-specific; spacing, radius, typography, shadow, and motion are shared.

An **alternate theme** is one JSON file in `packages/tokens/themes/`, named after its id. It builds on the light or dark `scheme` and lists only what it changes: colour roles under `color`, any other token under `tokens`. It cannot add names, so components work in every theme without a change. The contrast test covers every theme. `example.json` is a sample for the Storybook; the app does not load alternate themes yet.

The web app stores the choice with the account and in the browser. Toggle: Einstellungen → Allgemein → Darstellung.

## Naming

- Prefix: **`--dv-`** (e.g. `--dv-color-accent`, `--dv-space-md`, `--dv-radius-lg`).
- Radius scale capped at **12px** (`sm` 4, `md` 8, `lg` 12). No pill / `9999` radii in product UI.

## Rebuild

```bash
./scripts/packages.sh tokens
# or
pnpm --filter @docuvate/tokens build
pnpm --filter @docuvate/tokens test   # WCAG AA contrast + governance (palette freeze, scales, sync)
```

Edit JSON under `packages/tokens/tokens/` only. Do not hand-edit `dist/`.

## Lint and guards

- `packages/tokens/governance.test.mjs` enforces the palette freeze, light/dark parity, kebab-case names, no hex in static tokens, no duplicate primitive values, 4px-grid spacing, radius ≤ 12px, touch target ≥ 44px that the invitation mail uses the same colours and that `dist/` is in sync.
- `apps/web-next/test/tokens.test.js` keeps raw values out of the web app.

## Local stack (screenshots / QA)

With Docker available (`DOCKER_HOST` if remote daemon):

```bash
export DOCKER_HOST=tcp://127.0.0.1:2375   # when needed
docker compose -f docker-compose.yml -f docker-compose.screenshots.yml up -d postgres valkey minio worker api
pnpm --filter @docuvate/web-next dev
```

`docker-compose.screenshots.yml` skips the Ollama pull for faster API boot; auth uses `/api/auth` via the Vite proxy (see `apps/web-next/vite.config.js`).
