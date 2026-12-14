# QuizMate

**Vở ô li số — a digital squared notebook: learn clearly, fix what you got wrong.**

QuizMate is a quiz platform for Vietnamese learners with four roles: Student, Teacher, Parent and Admin. The look is the school notebook: ruled, margined, square-cornered and calm. Product UI is in English; quiz content is often Vietnamese, so every style here is tested with stacked diacritics (ặ, ỗ, ữ).

Built from `frontend/src/styles/theme.css`, `tailwind.css`, `shared/ui` and the approved redesign direction "Ô li" in `docs/redesign` (approved 2026-12-13).

## Personality and voice

| Is | Is not |
| --- | --- |
| Gently disciplined, clear, trustworthy | A noisy game show, heavy gamification |
| Short, specific, encouraging with evidence: "2 of 3 correct. Review the one you missed." | Hype: "Amazing!!! 🎉", "Oops!" |
| Ô li grid, notebook margins, mono numerals | Gradients, blobs, 3D illustrations, astronauts |
| The existing cyan, ink and paper | AI purple-pink, neon |

- Sentence case everywhere: "Manage curriculum", not "Manage Curriculum" (CR-14). Uppercase only for join codes and very short English eyebrows.
- Buttons are verbs that say what happens: "Start quiz", "Delete classroom", never "OK".
- Copy names the result and the next step. When a person views someone else's work, say "Student's answer", never "Your answer" (CR-11).
- Example data is real: Vietnamese geography and maths questions, never lorem ipsum or invented KPIs.

## Principles

1. **Question first, chrome second.** Quiz-taking and play screens drop the rail and everything that does not serve the answer (CR-10). Question text 18–20px, at most 72ch.
2. **One clear next step.** One `primary` button per region; the third action and beyond go to the overflow menu (CR-02).
3. **Wrong is data, not failure.** Results list mistakes first with a way to review; no trophy for a failed attempt.
4. **Consistency over novelty.** One pattern per problem: tabs, empty state, error, page header.
5. **Signature in small doses.** The ô li texture appears only at memorable moments.
6. **Accessible by default.** WCAG 2.2 AA is part of done.

## Colour

Two themes, light first. Components use the **semantic** tokens; primitives (`ink-*`, `paper-*`, `night-*`, `cyan-*`, …) only feed them.

- `brand-default` (cyan-700 / cyan-400) is for primary actions, focus, selection and links only — never a large section fill. Text on it is `text-on-brand` (white in light, cyan-950 in dark: white on cyan-400 fails at 1.81:1).
- `success-*` and `danger-*` mean correct/passed and wrong/failed, plus validation. Never decoration. While a learner is still answering, selection is brand, never green or red.
- `attention-default` (orange) is for flags, a timer under 10 seconds and non-destructive warnings.
- State is never colour alone: add an icon or a word (CR-16). Colours that must be told apart also differ in lightness; mastery uses a sequential cyan scale (`mastery-1…5`) with % labels, never red-versus-green.
- `border-control` passes 3:1 in both themes; do not lighten it. `text-muted` on `surface-muted` is 4.62:1 in light — the floor.
- Surfaces: `background-default` page, `surface-default` cards and dialogs, `surface-muted` hover and disabled, `background-sunken` sticky bars.

## Texture: ô li

`grid-line` drawn as a 16px square grid (`bg-notebook-grid` in the app). Allowed only on: the results band, join ticket and lobby, large empty states, landing, 404/403 (CR-09). Nowhere else.

## Type

- **Be Vietnam Pro** for UI and content (designed for Vietnamese; SIL OFL; Google Fonts). Fallback `Inter Variable`, then `system-ui`.
- **JetBrains Mono** for numbers: join codes, timers, scores, `3/5`, percentages, always `tabular-nums` (F5, CR-15).
- Scale (base 16, ~1.2): `display` 32 → `display-desktop` 40 from 768px; `h1` 24/700 page titles; `h2` 20/600 sections; `h3` 16/600 card titles; `question` 18 → 20 from 768px, 600, line height 1.6; `body` 16/1.6; `small` 14/1.6; `caption` 12/500; `numeric` 14/600 mono.
- Body line height stays ≥1.5 for stacked diacritics. No negative letter-spacing on body. With `line-clamp`, add `padding-block: .1em` so marks are not cut.

## Layout and shape

- Spacing is a 4px scale: `space-1` 4 … `space-16` 64, with semantic steps (`space-stack-md` 16, `space-section` 32, `space-page-x-mobile` 16, `space-page-x-desktop` 32).
- Corners are square-ish: `radius-control` 4px for buttons, inputs and answer options; `radius-container` 6px for cards and dialogs; `radius-pill` only for avatars and dots.
- Elevation: cards rest flat with a 1px `border-default` (`elevation-flat`); `elevation-raised` is a 1px rule under sticky bars; `elevation-overlay` for dialogs, menus and toasts.
- Containers: reading/form 960px, data 1280px, focus (take quiz) 720px with a sticky 64px action bar, play 1080px. Breakpoints 768 / 1024 / 1280 / 1440. Bottom nav (≤5 items) on phones, a 64px rail on tablets, a 240px rail from 1024px.
- Touch targets ≥44×44 on phones, answer options ≥56px tall, never under 24×24.
- Tables become list rows below 768px (below 1024px when wider than 5 columns); the action column is never hidden (CR-07).

## Icons

lucide only, 2px stroke, 16px inline, 20px in buttons and nav, 24px in empty states. Decorative icons `aria-hidden`; icon-only buttons need `aria-label` and a tooltip. No emoji as UI icons. Status icons: `check` success, `x` danger, `flag` attention, `circle-dashed` unanswered, a dot plus "Live" for live.

## Motion

`duration-instant` 80ms press, `duration-fast` 140ms hover and selection, `duration-base` 200ms dialogs and question change, `duration-slow` 320ms score bar (once). `easing-standard` in, `easing-exit` out. No looping decoration, no slot-machine counters, no default confetti. `prefers-reduced-motion`: opacity only, ≤80ms.

## Focus

Every interactive element shows a 2px `focus-ring` outline with a 2px offset (`--focus-width`, `--focus-offset`); `Highlight` in forced-colours mode.

## Logo

`assets/Logos`: the logomark is three rounded squares and a check — a grid of answers, one ticked. Pair it with the wordmark "QuizMate" set in Be Vietnam Pro 700, sentence case, in `text-default`. Use `quizmate-mark.svg` on light grounds and `quizmate-mark-on-dark.svg` on dark ones. In the app the mark is a CSS mask filled with `brand-default`, so it follows the theme.

## Components

Static renditions styled by `components/bundle.css` (classes prefixed `qm-`, built only from tokens). They show the intended states; the React implementations live in `frontend/src/shared/ui` and the feature folders named in each guideline.

| Group | Components |
| --- | --- |
| Actions | Button |
| Inputs | TextField, Checkbox (with Radio and Switch) |
| Data display | StatusBadge, ListRow |
| Navigation | Tabs (with SegmentedControl), PageHeader |
| Feedback | EmptyState, InlineAlert |
| Overlays | ConfirmDialog |
| Learning | AnswerOption, SegmentedProgress, ScoreBand, JoinTicket |

## Using it in code

Token names match the CSS custom properties in `theme.css` (`--brand-default`, `--text-subtle`, `--radius-control`, …). The app also keeps short aliases for shadcn and Tailwind: `--brand` = `brand-default`, `--surface` = `surface-default`, `--text-primary` = `text-default`, `--text-secondary` = `text-subtle`, `--border` = `border-default`, `--input` = `border-control`, `--ring` = `focus-ring`, `--radius` = `radius-container`. Prefer the semantic names in new code. Dark theme is `[data-theme="dark"]`, or `prefers-color-scheme` when no theme is set.

## Not synced

- `chart-1…5` (shadcn default oklch values, not yet aligned with the brand), `mastery-2` (a `color-mix`), `danger-hover`, `warning-subtle` and `warning-foreground` (they reference Tailwind palette colours that `theme.css` does not define) were left out.
- Font files are not copied: both families load from Google Fonts here and from `@fontsource` packages in the app.
- `Logo.svg` and `Logo2.svg` in `frontend/public` (the older compass mark with a gradient) were left out; the redesign replaces them with the grid logomark.
- Components are static renditions, not the React library; no live bundle was built. Not yet rendered: Select, Textarea, Sheet, Tooltip, Toast, Skeleton, DataTable, Pagination, NavigationRail, BottomNav, Timer, QuestionMap, ParticipantList, MasteryHeatmap, the Arcade boards (`docs/arcade`).
