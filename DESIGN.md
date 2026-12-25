---
name: "QuizMate · Light Cyan"
description: "Light-mode-only Cyan notebook grid design system for QuizMate (QM-97)."
colors:
  brand-strong: "#005a71"
  brand-default: "#0e7490"
  brand-subtle: "#def4ff"
  on-brand-strong: "#ffffff"
  on-brand-default: "#ffffff"
  on-brand-subtle: "#003544"
  focus-ring: "#0e7490"
  background-default: "#f7fafc"
  surface-default: "#ffffff"
  surface-subtle: "#f1f4f6"
  surface-muted: "#e6e8eb"
  text-default: "#181c1e"
  text-subtle: "#3f484c"
  text-muted: "#6f787d"
  border-control: "#c5d0d6"
  border-subtle: "#e2e8ec"
  success-default: "#15803d"
  success-container: "#dcfce7"
  on-success-container: "#14532d"
  warning-default: "#b45309"
  warning-container: "#fef3c7"
  on-warning-container: "#78350f"
  danger-default: "#ba1a1a"
  danger-container: "#ffdad6"
  on-danger-container: "#93000a"
  arcade-stage-deep: "#072a36"
  arcade-stage-mid: "#0b3c4d"
  arcade-nav-bg: "#06222c"
  arcade-glow: "#22d3ee"
  arcade-star: "#f59e0b"
  arcade-coin: "#fbbf24"
  arcade-heart: "#f43f5e"
typography:
  display:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.18
    letterSpacing: "-0.75px"
  h1:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.4px"
  h2:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.36
    letterSpacing: "-0.2px"
  h3:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.44
    letterSpacing: "0px"
  question:
    fontFamily: "Plus Jakarta Sans Variable, Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.1px"
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.54
  caption:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.15px"
  numeric:
    fontFamily: "JetBrains Mono Variable, JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0.25px"
    fontFeature: '"tnum"'
rounded:
  sm: "8px"
  control: "12px"
  md: "16px"
  overlay: "16px"
  lg: "20px"
  container: "20px"
  xl: "24px"
  hero: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.brand-default}"
    textColor: "{colors.on-brand-default}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
  button-secondary:
    backgroundColor: "{colors.surface-default}"
    textColor: "{colors.text-default}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  card:
    backgroundColor: "{colors.surface-default}"
    textColor: "{colors.text-default}"
    rounded: "{rounded.container}"
    padding: "24px"
  input:
    backgroundColor: "{colors.surface-default}"
    textColor: "{colors.text-default}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
---

## Overview

**Light Cyan (QM-97)** — light-mode-only on a subtle notebook grid; dark surfaces appear only in `.arcade-stage`.
Sources: [README & CR-01..CR-27](docs/design-system/README.md) · [light-cyan.md](docs/design-system/light-cyan.md) · [ui-ux-guardrails.md](docs/design-system/ui-ux-guardrails.md) · [stitch-coverage.md](docs/design-system/stitch-coverage.md) · [tokens.css](frontend/src/styles/tokens.css) · [theme.css](frontend/src/styles/theme.css) · [shared/ui](frontend/src/shared/ui). Dev gallery `/__ui` renders frames `00.02`–`00.04`.

## Colors

- **Brand:** `brand-default` (`#0e7490`) for primary/selected, `brand-strong` (`#005a71`) hover, `brand-subtle` (`#def4ff`) + `on-brand-subtle` (`#003544`) highlights.
- **Surfaces:** `background-default` (`#f7fafc`) with `24px`/`96px` Cyan grid lines; `surface-default` (`#ffffff`) cards; `surface-subtle`/`surface-muted` secondary fills.
- **Status:** `success`/`warning`/`danger` only for correctness, caution, or error (`CR-16`: pair with icon/text). Active quiz selections use brand Cyan.
- **Borders & focus:** `focus-ring` (`2px` outline, `2px` offset), `border-control` inputs, `border-subtle` dividers.
- **Arcade exception:** `arcade-*` tokens apply only inside `.arcade-stage`.

## Typography

- **Display/Headings:** `Plus Jakarta Sans` (`.type-display` steps down below `768px`).
- **Body/UI:** `Be Vietnam Pro`, sentence case (`CR-14`), no trailing periods on short labels.
- **Numeric/Codes:** `JetBrains Mono` `tabular-nums` (`CR-15`); join codes uppercase, `.12em` tracking (`CR-08`).
- **Clamping:** `.clamp-vi` (`padding-block: 0.1em`) prevents Vietnamese diacritic clipping (`CR-27`).

## Layout

- Sidebar `256px`, tablet rail `72px`, topbar `64px`/`56px`, bottom nav `64px`, max-width `1200px`.
- Stitch widths: `1440px`, `834px`, `390px` (zero overflow to `320px`, `CR-27`; table-to-list `CR-07`).
- Grid on `body` in [theme.css](frontend/src/styles/theme.css). Auth is single-column; quiz-take/play omit rail (`CR-10`). Spacing in `4px` steps (`8px` related, `16px` groups).

## Elevation & Depth

- Rest cards are flat with hairline borders (`CR-13`); shadows use `--shadow-*` tokens in [tokens.css](frontend/src/styles/tokens.css). No nested bordered cards.

## Shapes

- `--radius-control` (`12px`) inputs/buttons, `--radius-sm` (`8px`) chips, `--radius-overlay` (`16px`) dialogs, `--radius-container` (`20px`) cards, `--radius-hero` (`24px`) heroes.

## Components

Reuse [shared/ui](frontend/src/shared/ui): `PageHeader` (`CR-01`/`18`), `ListToolbar`/`Pagination` (`CR-19`), `DetailDrawer` (`CR-20`), underline `Tabs`/`SegmentedControl` (`CR-03`), `OverflowMenu`/`RowActions` (`CR-25`), `ConfirmDialog`/`StatusBadge` (`CR-22`), `IconButton` (`CR-26`), `EmptyState`/`LoadError` (`CR-05`/`21`).

## Do's and Don'ts

- **Do** use semantic tokens, touch targets `≥ 44px`, `:focus-visible`, `prefers-reduced-motion`, and ≤ 1 primary CTA per view/modal/drawer (Studio: `Cài đặt` → `Xem trước` → `Xuất bản`).
- **Don't** hardcode hex/primitives, add dark overrides outside `.arcade-stage`, signal state by color alone (`CR-16`), nest bordered cards, invent APIs, or override Stitch Light Cyan / CR rules with Impeccable.
