# Design system

Docuvate is a dense, calm tool for filing and finding documents. The UI favours scanning speed and trust over decoration: warm stone-grey surfaces, one vermilion accent, Inter type and a strict grid.

All values come from the design tokens in [`packages/tokens`](../packages/tokens) (see [Design tokens](design-tokens.md)). Apps consume them as `--dv-*` CSS variables. Do not hard-code colours or sizes, and do not fork a parallel theme system. The **Storybook** (`pnpm storybook`, source in [`apps/storybook`](../apps/storybook)) shows every token, component and theme from the same sources, with usage rules. The website shows the same pages at `/docs/design`, in German and English. Change it together with the design.

## Principles

1. **Calm surfaces, one accent.** Warm stone neutrals carry the layout; vermilion (`#d9480f`) marks the single primary action, the active place and focus. Never use the accent for decoration.
2. **Hierarchy through type and space, not boxes.** One `h1` per page (the `page-title` type role), then section titles. Separate groups with the spacing scale before reaching for borders, cards or colour.
3. **Stable layouts.** Hover, focus, selected, loading and error states never change an element's size or position. Reserve space for async content.
4. **Accessible by default.** WCAG AA contrast (enforced by token tests), a visible 2px focus ring on every control, 44px touch targets below 768px and full reduced-motion support.
5. **Tokens are the API.** Styles reference `--dv-*` tokens only. New values are added to `packages/tokens` with a reason, never inlined in a component.

## Colour

The palette is **frozen** (`packages/tokens/governance/color-freeze.json`); the token tests fail on any change. Light and dark always define the same roles.

| Role                | Token                      | Light     | Dark      |
| ------------------- | -------------------------- | --------- | --------- |
| Page background     | `--dv-color-bg`            | `#f3f3f0` | `#181a1d` |
| Raised surface      | `--dv-color-bg-raised`     | `#ffffff` | `#1f2226` |
| Muted surface       | `--dv-color-bg-muted`      | `#ecede9` | `#2e3237` |
| Text                | `--dv-color-text`          | `#1f2226` | `#f1f0ec` |
| Secondary text      | `--dv-color-text-muted`    | `#4c5258` | `#b3b8be` |
| Border              | `--dv-color-border`        | `#d8dad6` | `#363b41` |
| Divider             | `--dv-color-border-subtle` | `#e6e7e3` | `#2c3035` |
| Strong border       | `--dv-color-border-strong` | `#b5b9b4` | `#4a5057` |
| Accent (brand mark) | `--dv-color-accent`        | `#d9480f` | `#d67a50` |
| Accent fill         | `--dv-color-accent-fill`   | `#a8451c` | `#d67a50` |
| Accent text         | `--dv-color-accent-text`   | `#9c3f18` | `#e48b5e` |
| Focus ring          | `--dv-color-focus`         | `#d9480f` | `#eb966b` |
| Success             | `--dv-color-ok`            | `#065f46` | `#72c9a6` |
| Warning             | `--dv-color-warn`          | `#b45309` | `#e0b56a` |
| Danger              | `--dv-color-danger`        | `#b91c1c` | `#e18c89` |

Inbox, suggestion and label-preset colours have their own tokens (see the Storybook). Use `--dv-color-accent-fill` with `--dv-color-on-accent` for fills and `--dv-color-accent-text` for accent-coloured text and links. Themes switch with `data-docuvate-theme` on `<html>`: `light`, `dark`, or an alternate theme (see [Themes](design-tokens.md#themes)).

## Type

- **Inter** for UI text in the app and on the website, **IBM Plex Mono** for code and identifiers.
- Use the **semantic type roles** (`--dv-type-<role>-size|line-height|weight|tracking`): `display`, `page-title`, `section-title`, `card-title`, `body`, `lead`, `label`, `caption`, `overline`. Fall back to the `--dv-font-size-*` scale only when no role fits. Never set font sizes in pixels or raw rem.
- Labels are short nouns (Rechnung, Versicherung, Fahrzeug), not verb phrases.

## Size, spacing and shape

- **8px rhythm.** Spacing comes from `--dv-space-*` (2xs 4px … 3xl 72px); layout gaps from `--dv-layout-section-gap` / `--dv-layout-stack-gap`.
- **Control heights:** `--dv-control-height-xs` 28px (editor ribbon and status bar), `--dv-control-height-sm` 32px, `--dv-control-height-md` 36px (fields and buttons of the app), `--dv-control-height` 40px, `--dv-control-height-lg` 44px. Below 768px `--dv-control-height` becomes `--dv-control-touch-target` (44px), so any control sized with it is touch-compliant automatically.
- **Inline text actions** (standalone text links and `summary` toggles) use `min-height: var(--dv-control-inline-target)` (24px, WCAG 2.5.8) on desktop so table rows keep their height, and `var(--dv-control-touch-target)` (44px) below 768px.
- **Radii** stay at or below 12px: use the aliases `--dv-radius-control`, `--dv-radius-surface`, `--dv-radius-badge`, `--dv-radius-chip`. No pill-shaped controls.
- **Borders and focus:** `--dv-border-width-hairline` / `thick`; focus rings use `--dv-focus-ring-width` (2px) and `--dv-focus-ring-offset` with `--dv-color-focus`.
- **Elevation:** `--dv-elevation-0…4` (flat → overlay). Cards use `elevation-1`; popovers `elevation-3`; dialogs `elevation-4`.
- **Layers:** z-index only via `--dv-z-*` (base, sticky, dropdown, drawer, modal, popover, toast, tour); 1 and 2 may order the parts of one component.
- **Motion:** `--dv-motion-duration-instant|fast|normal|slow` with `--dv-motion-easing-standard|emphasized|enter|exit`. `prefers-reduced-motion: reduce` collapses all animation durations and turns transitions off (emitted by the token build).
- **States:** `--dv-state-disabled-opacity`, `--dv-state-hover-mix`, `--dv-state-pressed-mix`, `--dv-state-selected-mix`.

## Layout

- A 12-column grid on desktop and tablet and 4 columns on mobile, with token-defined gutters and margins.
- Page width `--dv-layout-page-max` (wide views `--dv-layout-page-wide-max`), padding `--dv-layout-page-pad` (`-mobile` below 768px), readable text width `--dv-layout-readable-max`.
- Dialogs share `--dv-layout-dialog-width` (35rem).
- Forms with unsaved changes use the shared save bar and confirm with a short "saved" state.

## Components

The web app's building blocks live in `apps/web-next/src/components/kit.js`, their styles in
`apps/web-next/src/ui.css`. Use them instead of styling raw elements.

- **Actions:** `Btn` (`kind`: primary, ghost, danger, or sm for a low one) and `IconBtn` for a symbol alone.
- **Choices:** `Switch` for on and off, `Seg` for one of a few options.
- **Lists:** `Search` narrows a list while typing, `Filter` by kind, `Tabs` lead to the parts of a page. `Card` is the one card of a grid (marketplace, schemas, labels, connectors); with `href` or `onClick` the whole card opens it and takes the hover border. `ListBar` puts search, filters and the switch between cards and list above a list, `NoHits` stands there when nothing fits; the choice is kept per person with `A.keepView`. All in `components/parts.js`, like the next line.
- **Information:** `Note` for something to know at this place, `Toast` after an action, `Tag` for a label, `Bar` for a share, `DropZone` for files. `Commands` (`components/commands.js`) is the search over the page.
- **State:** `Badge` with a `tone`: ok, warn, err, info, acc, or none for neutral.
- **Code:** `CodeBlock` (`components/codeBlock.js`) for every example, command and response, with a copy
  button and an optional line wrap. `highlight()` in `apps/storybook/highlight.js` prepares the colours
  at build time; without them the code is plain. New languages are added there.
- **On the website too:** a shared component has its own CSS file and a small `.d.ts` next to it, takes
  its language as a property and imports only the symbols it shows (`Glyph`). The website imports it from
  `@docuvate/web-next/src/components/`. So far these are `CodeBlock` and `Select`, with the look of all
  fields in `field.css` (class `input`) and of popups in `popover.css`. Buttons, badges, tags, filters
  and search share `controls.css`; the website writes them as plain elements, mostly links, with the
  class names below. `btn lg` is the size for the main step of a website page. A popup takes the theme of the
  part of the page it belongs to (`data-docuvate-theme`).
- Each has exactly one style rule. Extensions of the hosted edition that build plain elements use the
  same class names (`btn`, `icon`, `switch`, `seg`, `badge` plus tone, `tagc`, `fchip`, `search`).

### Fields

Text, date, list and long text share one rule in `ui.css` ("fields"): same height, padding, border,
radius, arrow and focus ring. It applies to every field inside `.ui` and to `.input` in the editors.

- One field per line, name on the left (`dl.kv.props`) or above (`Field` in `kit.js`).
- What belongs to a field stands below it: chosen labels as chips, hints and links as small text.
- Every date uses `DateField` (`components/dateField.js`): typed or picked in its calendar, never `type="date"`.
- Every whole number with a unit uses `NumberField` (`components/numberField.js`). Where no limit is a choice, `unlimited` names it; its value is `Infinity`.
- The panel next to a document consists of `PaneSection` and `Props` (`components/parts.js`): one head per section, the names of the fields in one column.
- Every list to choose from uses `Select` (`components/select.js`), never the browser's `<select>`, which looks different on every device. `Popover` (`components/popover.js`) places its list and the calendar.
- A list whose job is to add something names it („Label hinzufügen …“), never just "+".
- Do not set height, border or arrow on a single field. Dense bars use `.rsel`.

## Governance

- **Colour is frozen.** Changing a colour requires updating `color-freeze.json` in the same PR with design sign-off.
- **New tokens need a reason.** Add the value to `packages/tokens/tokens/*.json` with a `comment`; the build rejects duplicate names and the tests reject duplicate primitive values, off-grid spacing, radii above 12px and touch targets below 44px.
- **No raw values.** `apps/web-next/test/tokens.test.js` fails on hard-coded colours, font sizes, weights, spacing, radii, borders, shadows and layers in the app, on variables that do not exist, and on components a page builds by hand (buttons, badges, notices, labels, tabs, lists, date fields and more).
- **Storybook coverage.** `pnpm --filter @docuvate/storybook test:browser` opens every story in every theme, runs its interactions and checks accessibility (axe).
- **Regression coverage.** `e2e/tests/smoke/web-app.spec.ts` opens every page in both themes, on a desktop and a phone, and checks contrast (axe) and side scrolling.

## Anti-patterns

- Hard-coded colours, pixel sizes, one-off radii or z-indexes.
- Gradients, oversized rounded tags or decorative illustrations in the app.
- Layout shifts between interaction states.
- English-only copy on German screens (all UI text goes through i18n).

## Open

- The website uses the app's colours: `apps/site/src/styles/palettes.css` maps its roles to the shared tokens and only adds the API method colours and the bands that are dark in both themes. The glow and the paper on the landing page are artwork with their own colours. Stylelint (`apps/site/stylelint.config.js`) fails on hard-coded type sizes, weights, spacing, radii and layers.
- The API reference on the website takes its colours, type and radii from the same tokens (`apps/site/src/styles/scalar-site-overrides.css`).
- The app offers only light and dark. The design page „Themes“ (`/docs/design/themes`) lists what is needed to offer more.
