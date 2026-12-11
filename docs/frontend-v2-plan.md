# Frontend V2 plan: foundation and architecture migration

Status: **Phases 1–9, 11 and 12 implemented; Phase 10 (Astryx) in progress.** On 2026-12-11 the frontend V2 work and branch `v2` (backend V2: curriculum, classrooms, assignments, analytics) were combined on `docs/backend-refactor-plan`; Phase 12 ported the frontend to the V2 contracts, see [§13.2](#132-integration-with-backend-v2-2026-12-11). D4 is open. Last updated: 2026-12-11. Decision record: [ADR 0006](adr/0006-frontend-foundation-from-reference-design-system.md).

Reorganise `frontend/` on a foundation modelled on an internal, production frontend (the **reference frontend**, written `$REF` below: a private repository checked out locally, paths relative to its root) and move every feature onto the V2 backend contracts on this branch. The principle is **Reuse first, Adapt second, Build last**, applied under two decisions taken on 2026-12-10: **rules only** (D1) — QuizMate copies no asset or source from the reference — and **keep the current look** (D7) — the current QuizMate UI is the visual baseline; what QuizMate learns from the reference is how a frontend is *organised*: layers, feature layout, data layer, state, error handling, auth, shared components and behavioural UI rules. Reuse means reusing what QuizMate already has, adapt means re-implementing the reference's organisation and behaviour in React, and build covers the rest.

How to read this document:

- **Verified** marks a fact read from source code (reference, `frontend/`, or `backend/`) during the audit on 2026-12-10.
- **Proposed** marks a decision this plan introduces. Each has a justification.
- The reference repository is private. This repository is public, so this plan names reference files by path only, quotes no reference source, lists no token values, and copies no reference asset (D1, decided 2026-12-10).

Contents: [1 Reference analysis](#1-reference-frontend-analysis) · [2 Current frontend](#2-quizmate-current-frontend-assessment) · [3 Gap analysis](#3-frontend-v1-vs-v2-gap-analysis) · [4 Inventory](#4-reuse-and-adaptation-inventory) · [5 Architecture](#5-proposed-frontend-architecture) · [6 Folder structure](#6-proposed-folder-structure) · [7 File-level plan](#7-file-level-migration-plan) · [8 Dependencies](#8-dependency-migration-plan) · [9 Backend V2 integration](#9-backend-v2-integration-plan) · [10 Breaking changes](#10-breaking-changes-inventory) · [11 Reference feature](#11-reference-feature-specification) · [12 Guidelines](#12-feature-development-guidelines) · [13 Roadmap](#13-phased-implementation-roadmap) · [14 Definition of Done](#14-definition-of-done) · [15 Open decisions](#15-open-decisions) · [A Implementation specification](#appendix-a-implementation-specification)

---

## 1. Reference frontend analysis

### 1.1 The fact that shapes the whole plan (verified)

| | Reference frontend | QuizMate frontend |
|---|---|---|
| Framework | Angular 21 (zone.js), standalone components, signals | React 18 (types for React 19 installed) |
| Build | Nx monorepo, `@angular/build` (esbuild), pnpm | Single Vite 6 app, npm |
| Widgets | DevExtreme (commercial licence) under most inputs and popups, AG Grid | Radix UI via shadcn/ui (new-york) |
| State | NgXs (legacy) → NgRx Signal Store (target) | React Query 5 wrapped in React contexts |
| Styling | Tailwind 4.3 (CSS-only config) + global SCSS for DevExtreme overrides | Tailwind 4.0 + shadcn CSS variables |
| Forms | Signal per field + input error props; DevExtreme validators | react-hook-form + zod |

**Consequence:** no reference component, store, guard or interceptor can be copied into QuizMate. Framework-free assets (token theme, class maps, icons) could technically transfer, but the rules-only decision (D1) excludes them. What transfers is the component APIs, interaction rules, copy rules, token naming structure, layering and naming conventions — re-implemented in React using Astryx components and QuizMate's own visual values for V2.

Rewriting QuizMate in Angular to reuse components directly was considered and rejected (see [ADR 0006](adr/0006-frontend-foundation-from-reference-design-system.md)): the reference components wrap DevExtreme, which needs a commercial licence QuizMate does not have, so even an Angular rewrite would have to rebuild every input and popup.

### 1.2 Architecture and folder structure (verified)

- **Layer system**, enforced by `@nx/enforce-module-boundaries` tags (`$REF/AGENTS.md`, `$REF/eslint.config.mjs`): `configuration → utils → common → domain → data-state → ui → feature → shell → app`. `ui` may depend only on configuration, utils, common and other ui; `domain` is framework-free (`$REF/docs/adr/` ADR 0007).
- **Scopes**: a product imports only itself and `shared`. A `shared` lib must have two or more consumers, otherwise it moves into the product (gate `tools/gates/check-shared-single-consumer.mjs`).
- **Feature lib layout** (`$REF/libs/remote-custom-app/features/role-management/src/lib/`): `configurations/{consts,enums}/` (incl. `messages.const.ts`), `data/models/{request,response,view}/`, `data/mappers/`, `data/repositories/` (abstract), `data/services/` (implementation), `stores/`, `containers/`, `views/`, `utils/`; `src/index.ts` barrel and `src/lazy.ts` for routes and deferred blocks. Folder names plural.
- **File suffixes**: `.container`, `.view`, `.page`, `.store`, `.repository`, `.service`, `.mapper`, `.request`, `.response`, `.model` (view models are classes suffixed `VM`), `.const`, `.utility`.
- **Smart/dumb split** (`$REF/dop/kb/patterns/container-view.md`): containers own the store, repository and dialogs; views take inputs and emit outputs.
- **Lazy loading** (`$REF/dop/kb/patterns/lazy-entry.md`): routes and deferred UI import only through `lazy.ts`; every lazy block has an error fallback (`$REF/libs/shared/ui/loading/src/lib/components/` defer-load-error, modes page|toast|inline|silent).
- **Code style**: Prettier with tabs (width 4), single quotes, 100 columns; Tailwind only; no component stylesheets; no inline `style`.

### 1.3 Design tokens (verified)

| Category | Source of truth | Notes |
|---|---|---|
| Colour | Figma Variables export `$REF/libs/styles/tailwind/configuration/metadata/Colors.json`, merged in `$REF/libs/styles/tailwind/configuration/color.ts` | Generated by `$REF/tools/build/generate-design-tokens.ts` into `$REF/libs/styles/tailwind/generated/theme.generated.css`: one `@theme` block, about 326 colour tokens, drift check `$REF/tools/gates/check-tokens-drift.mjs` |
| Palette ramps | same | `blue` (primary), `black` (neutral), `gray`, `red`, `green`, `yellow`, `orange`, `violet`, `turquoise`, `jade`, `base-white/black` |
| Semantic colour | same | `background-*`, `surface-*`, `on-surface-*`, `border-*`, `accent-*`, `destructive-*`, `success-*`, `disabled-*`, `expression-<hue>-*` (tags), `focus-shadow-*`, `drop-shadow-*` |
| Typography | `metadata/TypographyProperties.json` (reference only, not generated); headings in `$REF/libs/styles/core/_design-system.scss` | Inter only; base 14px; 12-step size/line-height scale; weights 400/500/600 |
| Spacing | generated `--spacing: 0.0625rem`; steps in `metadata/Spacing&Sizing.json` | **1 Tailwind unit = 1px** (`p-16` = 16px) |
| Radius | `metadata/Border&Radius.json` (not generated) | Stock `rounded-*` plus arbitrary values; buttons 10/8/8/6px for L/M/S/XS |
| Shadow | `metadata/EffectProperties.json`; utilities in `$REF/libs/styles/tailwind/tailwind.css` | Four drop shadows (xs–lg) and two 3px focus rings (accent, destructive) |
| Breakpoints | `theme.generated.css` | Stock Tailwind plus one extra-large step; must be declared in rem |
| Motion | `$REF/libs/styles/tailwind/animations.css` | `--animate-*` panel, fade and slide keyframes, 200–500ms |
| Z-index | none | Numeric classes only |
| Dark mode | none | Single Figma mode; no `dark` variant anywhere |

### 1.4 Theme configuration and styling conventions (verified)

- Tailwind entry `$REF/libs/styles/tailwind/tailwind.css`: imports theme and utilities only (no preflight; a SCSS reset instead), `@source` scans `.html`/`.ts`, `@custom-variant hover (&:hover)`, legacy `@utility` blocks (`focus-shadow-*`, `shadow-drop-xs`, `font-size-*`, `line-height-*`, `border-radius-*`).
- Guardrails in `$REF/tools/gates/check-tailwind-guardrails.mjs` and `$REF/tools/gates/lib/tailwind-v3-class-rules.mjs`: no `tailwind.config.*`; important as suffix (`p-8!`); no Tailwind in SCSS; rem breakpoints; bans bare `ring`, `outline-none`, named spacing and named z-index, `*-opacity-*`. Developer guide: `$REF/docs/guidelines/tailwind-v4.md`.
- Components consume tokens only through Tailwind classes, typically a class map per variant — for example the button spec `$REF/libs/shared/ui/button/src/lib/cui-button-v2/configurations/button.theme.ts` (type × style × size × state).
- Global SCSS (`$REF/libs/styles/core/_global-styles.scss`) is almost entirely DevExtreme overrides and is not portable.

### 1.5 Base and shared components (verified, `$REF/libs/shared/ui/`)

| Group | Components (path under `$REF/libs/shared/ui/`) | API essentials |
|---|---|---|
| Buttons | `button/.../cui-button-v2/`, icon button in the same folder, `dropdown-button/` | `type` Primary/Secondary/Tertiary, `style` normal/destructive, `size` L/M/S/XS, `text`, `leadingIcon`, `trailingIcon`, `activated`, `pressed`; icon button requires `ariaLabel` |
| Text input | `input/src/lib/components/text-box/`, `title-input/`, `multi-text-input/`, `search-text-box/` | `value`, `isRequired`, `hasError`, `placeholder`, `maxlength`, `disabled`; error text rendered under the field; search box debounces 350ms with clear button |
| Selection | `input/.../select-input/` (newest), `select-box/` single/multiple, `checkbox/`, `switch/`, `radio-button/` | `isError` + `errorText`; checkbox `title` + `description` row |
| Date/time | `date-time/` | date picker, range, time picker |
| Dialogs | `dialog/src/lib/popup-container/`, `form-layout/`, `confirm-popup/` | popup: `visible`, `title`, `width`, header/footer slots, `closeOnOutsideClick`, `fullScreenOnMobile`, `isFormDirty`; form layout: `title`, `submitButtonText`, `cancelButtonText`, `submitButtonDisabled`; confirm: see 1.8 |
| Popovers | `dialog/.../popover/`, `confirm-popover/`, `action-menu-popover/` | popover anchored to a target; inline yes/no; action menu with items, search, loading |
| Tooltip | `$REF/libs/shared/common/directive/src/tooltip/tooltip.directive.ts` | text tooltip directive |
| Navigation | `tab/` (tabs, segments), `breadcrumb/`, `stepper/` | tabs with counts; segmented control; stepper with `linear` |
| Feedback | `empty-placeholder/`, `loading/` (load panel, progress loading, defer-load-error), `grid-skeleton-loader/`, `banner/` | empty state with image, title, description, optional action; skeleton rows |
| Table | custom-app scoped table `$REF/libs/remote-custom-app/shared/table/src/lib/components/table/` | `columns: ColumnConfig[]`, `isLoading`, `skeletonRowCount`, row click/context menu |
| Not present | drawer/side panel, textarea | — |

### 1.6 Layout, navigation and responsive behaviour (verified)

- App shell `$REF/apps/hosts/<host>/src/apps/applications/shell/components/container/default-layout-container/`: loading → error page → optional alert bar → collapsible left navigation rail → top header → routed body → notification container.
- Layout feature libs in `$REF/libs/remote-layout/features/src/lib/` (header, navigation-bar, user-profile, notification-popover) and status pages in `$REF/libs/remote-layout/page/src/standalone-components/` (not-found, access-denied, coming-soon, no-connection).
- Pages with tabs use **routed tabs** (`$REF/dop/kb/patterns/routed-tabs.md`).
- **Desktop only.** Non-desktop devices get a mobile landing page; popups offer `fullScreenOnMobile`.

### 1.7 Forms and validation (verified)

No form framework: a signal per field in the container, a computed `isSubmitDisabled`, and `submit()` calling the store then notifying (`$REF/libs/remote-custom-app/features/role-management/src/lib/containers/role-form/`). Field errors use the input's own error props and render as small text under the field. Server refusals (duplicate name) appear inline under the field after submit; uniqueness is never checked against the client list (`$REF/dop/kb/patterns/duplicate-naming.md`). Unsaved-changes guard via `$REF/libs/shared/utils/base-classes/src/lib/has-dirty-check.component.ts` and the popup's `isFormDirty`.

### 1.8 Overlays, confirmation and feedback (verified)

- **Dialog pattern** (`$REF/dop/kb/patterns/dialog.md`): the container owns a `visible` flag and renders the dialog only while open; the dialog takes `visible` as a two-way input; form dialogs use the form layout.
- **Confirm** (`$REF/libs/shared/ui/dialog/src/lib/confirm-popup/confirm-popup.view.ts`): `titleConfirm`, `textContent`, `confirmButtonText`, `cancelButtonText`, `confirmButtonType` (danger for destructive), `showWarningIcon`; variants: typed-name confirmation, **required replacement picker** (`replaceItemRequired`, `replaceItems`, `selectedReplaceItem`), single-button blocking. `closeOnConfirm` defaults to true; a confirm that awaits a request sets it false and closes on success.
- **Notifications**: a static helper `$REF/libs/shared/utils/helper-classes/src/lib/notification.helper.ts` with `success|error|info|warning`; bottom-centre, 3.5s, click to close, consecutive duplicates suppressed, generic error fallback.
- **Copy** (`$REF/dop/kb/patterns/copy-and-messages.md`): every visible string lives in the feature's `configurations/consts/messages.const.ts`; never invent copy; backend message first, local constant as fallback; success wording "<action> <object> succeeded". Accessible names double as test locators; icon buttons always have one.

### 1.9 Loading, empty and error states (verified)

- Distinguish **none yet** from **no results** (search or filter active); the store exposes a narrowing flag (`$REF/dop/kb/patterns/mgmt-table.md`).
- Lists show skeleton rows while loading; a separate request status (`idle|loading|loaded|error`) is added only when a view must tell empty from failed (`$REF/AGENTS.md`, State Management).
- The UI hides or disables by permission, but the backend's refusal is always surfaced.

### 1.10 API client, errors, auth and permissions (verified)

- Base URL from an injection token; endpoint paths are constant dictionaries (`$REF/libs/shared/configuration/<api-entry>/src/lib/endpoint/*.ts`); services build URLs with private helpers and a query-string utility.
- One API interceptor (`$REF/apps/hosts/<host>/src/apps/configurations/app-interceptor/`): adds the bearer token only for the API origin; 401 → logout; 403 → forbidden page with a fixed message; every error normalised to `{message, httpStatusCode}`; 5xx detail hidden outside development. A second interceptor performs single-flight token refresh.
- Global error handler logs and reloads on lazy-chunk load failure; it shows no toast.
- Session store (`$REF/libs/shared/data-access/session-state/src/lib/store/session.store.ts`) with `isLoggedIn`, `currentUser`, `logout(redirectUrl)`; guards `authGuardCanActivateFn`/`CanMatchFn` (redirect with `returnUrl`) and can-login / can-deactivate guards (`$REF/libs/shared/common/guard/src/lib/`).
- Permissions (`$REF/dop/kb/patterns/permissions.md`): route guard on a permission list redirecting to Forbidden; per-record permissions come from the response; never mirror the role matrix on the client.

### 1.11 State, caching and data fetching (verified)

- Repository pattern: abstract repository + service implementation provided on the container; mappers turn responses into view models and filters into requests (`$REF/dop/kb/patterns/data-layer.md`).
- Signal store per feature (`$REF/dop/kb/patterns/signal-store.md`): state factory (never a shared initial object), computed derivations, methods; never mutate values read from the store; `runRequest` (`$REF/libs/shared/utils/observables/src/lib/run-request.ts`) shares a request and reports unhandled errors.
- **No HTTP cache**: lists reload when a screen opens.

### 1.12 What a complete feature looks like (verified)

Canonical exemplar `$REF/libs/remote-custom-app/features/role-management` (management table + filter popover + create/edit dialog + confirm delete + toasts); a second, cleaner example with a `lazy.ts` entry is `$REF/libs/remote-custom-app/features/user-management`. The audit found deviations in the exemplar itself (literal strings in templates, error handling via `catchError` instead of `runRequest`, a legacy raw popup), so **QuizMate copies the rules, not every line**.

---

## 2. QuizMate current frontend assessment

All verified in `frontend/src` (356 files, about 28k lines).

| Area | Today | Assessment |
|---|---|---|
| Structure | `pages/`, `features/<name>/{api,components,contexts|context,hooks,schemas,types,utils}`, `components/{ui,shared}`, `api/`, `services/`, `hooks/`, `layouts/`, `types/`, `utils/`, `lib/` | Two API homes (`src/api/*` and `features/*/api`); raw `api.post` in `features/quizzes/components/quiz-form/AIQuizDialog.tsx`; `quiz-studio/useQuizStudio.ts` under `components/`; `context/` vs `contexts/`; empty `features/quizzes/contexts/participant/TakeQuizContext.tsx` |
| Routing | `src/App.tsx` + nested `<Routes>` in `src/components/auth/AuthenticatedApp.tsx` | No admin guard (role check inside `pages/admin/CategoryManagementPage.tsx`); unused `layouts/ProtectedRoute.tsx`; unknown authenticated paths render blank; `MainLayout` hardcodes padded path prefixes |
| Auth | JWT in `localStorage["token"]`; interceptor in `src/api/index.ts`; `AuthContext` + `useAuthQuery(["auth"])` | Login/register typed as `{token,user}` but backend returns a flat `UserResponse` / `{username,email,token}`; writes to unused key `["currentUser"]`; request-interceptor error not returned; 401 → hard redirect |
| API | one axios instance, 10s timeout, absolute base URL; Vite proxy unused | No error normalisation; English and Vietnamese messages mixed; no query-key factory; invalidation lists copy-pasted; studio, AI dialog, join and participant fetch outside React Query |
| Realtime | `services/signalr/hubs/webSocketHub.ts` (`ReceiveMessage` envelope, numeric codes), `quizSessionHub.ts`; separate connections in `useQuizLeaderboard.ts` and `services/quizPublisher.ts` | Envelope and codes match V2; payload types lag (see §3); several connections instead of one; dead `/hubs/quiz-session` code in `hooks/deprecated/` |
| Styling | `src/style.css`: default shadcn neutral oklch tokens, unused `.dark` set, 170 lines of carousel CSS with v3 `theme()` calls | Brand colour hardcoded (≈300 `cyan-*` classes, ≈340 `gray/slate-*`); semantic token classes ≈87 uses outside `components/ui` |
| UI kit | 27 shadcn components in `components/ui` | Duplicated feature components (`QuizCard` ×3, `ErrorState`/`LoadingState`/`ScoreBadge` per sub-feature); three confirmation styles |
| Forms | RHF + zod in auth, settings, legacy quiz form; plain `useState` in Quiz Studio and `CategoryFormDialog` | Inconsistent validation display; studio validation goes to toasts |
| Feedback | react-hot-toast; `<Toaster>` only inside `MainLayout` (missing on the landing page) | No dedupe; ad-hoc wording |
| Dead code | `hooks/deprecated/*` (8), `ProtectedRoute.tsx`, `BackButton.tsx`, `quiz-results/NextSteps.tsx`, `quiz-form/MultiStepQuizForm.tsx` (+ `QuizFormContext`), `participant/QuestionTransition.tsx`, `quiz-card/CreateQuizModal.tsx`, `category-detail/ViewMode.tsx`, `components/ui/carousel.tsx`; unused API functions | Remove |
| Dependencies | unused `@headlessui/react`, `react-tooltip`, `uuid`, `date-fns`; v3-era `tailwindcss-animate`; React 18 runtime with React 19 types | Remove or align |
| Quality | no tests; ESLint flat config without `eslint-plugin-react`; Prettier installed without config; README is the Vite template | Add a minimal test and lint baseline |
| Language | UI mostly English, 15 files with Vietnamese strings; `index.html` `lang="en"` | Needs one decision (§15) |

**Keep** (verified useful): Vite + React + TypeScript; Tailwind 4; TanStack Query; axios; react-hook-form + zod; `@microsoft/signalr`; `qrcode.react`; `utils/entity-id.ts`; `features/quizzes/utils/guestSessionStorage.ts` (logic); the realtime envelope parsing in `webSocketHub.ts`; the publish flow logic in `services/quizPublisher.ts` (200/202, `errors[]`, codes 300/301, polling fallback).

---

## 3. Frontend V1 vs V2 gap analysis

The frontend on this branch already calls V2 routes (no call targets a removed legacy route — verified against `backend/QuizMate.Api/Controllers/` and commit 0a4d28d). The gaps are response shapes, unused V2 capabilities and cross-cutting rules.

### 3.1 Contract mismatches (verified, must fix)

| Contract | V2 backend | Frontend today | Files |
|---|---|---|---|
| `POST auth/login` | flat `UserResponse` incl. `token` | expects `{token, user}`; works only because `/auth/me` is refetched | `features/auth/api/index.ts`, `features/auth/contexts/AuthContext.tsx` |
| `POST auth/register` | `RegisterResponse {username, email, token}` | expects `{token, user}` | same |
| Session participant | `{participantId, userId, username, score, isGuest, joinedAt}` | reads `isActive`, `leftAt`, `userName` | `features/quizzes/api/sessionApi.ts`, `hooks/participant/useParticipateQuiz.ts` |
| Realtime 100/101/105/106/107 payloads | carry `participantId`, `isGuest`; results carry `status`, `startedAt`, `isActive`, `rank` | types lack them; UI keys participants by `userId`, which is **negative for guests** | `services/signalr/hubs/webSocketHub.ts`, `quizSessionHub.ts`, `features/quizzes/types/quizSession.ts` |
| Session status / live state | status `Waiting|Active|Completed`; live state `Active|BetweenQuestions|ShowingResults|Ended` | enum has `WaitingToStart`, `Paused` | `features/quizzes/types/quizSession.ts` |
| Quiz list filters | `page, pageSize, search, categorySlug, duration, isPublic, difficulty, status, tag, isDescending, sortBy` | sends ignored `categoryId`, `searchText`, `limit`, `sortDirection`, `timeFrame`, `quizType` | `src/api/quiz.ts`, `features/library/api/index.ts` |
| Errors | RFC 7807 ProblemDetails; `ValidationProblemDetails.errors` dictionary; extensions `code` (account conflicts) and `errors[]` (publish) | parsed ad hoc in three places | `features/auth/utils/index.ts`, `sessionApi.ts`, `quizPublisher.ts` |
| Write responses | create → 201 + id; update/transition → 200 + id; delete/void → 204 | some callers expect entities back | all mutation callers |
| Dates | ISO strings; legacy Npgsql timestamps likely **without offset** (`backend/QuizMate.Infrastructure/DependencyInjection.cs`) | parsed as local time | every date display |
| AI draft | 30s upstream timeout, 429 rate limit | shared 10s axios timeout; 429 unhandled | `AIQuizDialog.tsx` |
| Leaderboard GET | `[Authorize]` | rendered for anonymous visitors → 401 | `features/quizzes/hooks/useQuizLeaderboard.ts` |
| Hub base URL | — | `https` fallback in `api/index.ts`, `http` in `webSocketHub.ts` | both |

### 3.2 V2 capabilities without a frontend consumer (verified)

| Capability | Endpoint(s) | Proposed handling |
|---|---|---|
| Reviews + summary | `GET/POST/PUT/DELETE api/quizzes/{quizId}/reviews[/{reviewId}]`, `GET .../reviews/summary` | Add to quiz detail (Phase 7) — confirm product scope (§15) |
| Result history | `GET results/mine` (paged); admin `GET results` | Add "My results" to Library (Phase 7) — confirm scope |
| Session results after reload | `GET quiz-sessions/{id}/results` | Use as REST fallback when the 106/107 push was missed (Phase 7) |
| Close session | `POST quiz-sessions/{id}/close` (idempotent) | Use when the host leaves a completed session |
| Image cleanup | `DELETE quizzes/thumbnails/{publicId}`, `DELETE quizzes/question-images/{publicId}` | Call when an image is replaced or removed in the studio |
| Admin quiz list | `GET quizzes/management` | Optional admin screen — confirm scope |
| Category by id | `GET categories/{id}` | Not needed (list holds all fields) |

### 3.3 Features: keep, refactor, rewrite

| Feature | Decision | Why |
|---|---|---|
| Admin categories | **Rewrite first** as the reference feature (§11) | Maps one-to-one onto the reference management-table exemplar |
| Auth, settings | Refactor onto the new session/form/error foundation | Small, contract fixes needed |
| Quiz Studio (create/edit, AI draft, publish) | Rewrite containers/views; keep publish and autosave logic | Plain `useState` form, validation in toasts, manual fetching |
| Legacy multi-step quiz form | **Delete** | Superseded by Quiz Studio; only reachable from the navbar dialog |
| Discover, quizzes browse, categories browse, quiz detail | Refactor onto shared cards, lists and states | Duplicated cards, ignored filters |
| Library | Refactor; add result history if in scope | Two API homes for the same calls |
| Take quiz, results | Refactor | Custom confirmation modal; context wrappers |
| Host, join, participate, session report | Rewrite the realtime layer; refactor views | Contract lag, guest ids, several connections, duplicated state components |
| Landing | Move into `features/landing`, no visual change | Marketing page; keep content and look |

---

## 4. Reuse and adaptation inventory

Paths in the first column are under `$REF` and record **where a rule came from**; the rules themselves are restated in [Appendix A](#appendix-a-implementation-specification), so implementing needs no access to the reference repository.

**Rules only (D1) and current look kept (D7), both 2026-12-10.** Nothing from the reference is copied into QuizMate, and the reference's visual language is **not** adopted: colours, typography, spacing, radii, shadows, icons and component looks stay as QuizMate renders them today. QuizMate adopts the reference's *organisation* — layering, feature folder layout, file naming, data layer, state, errors, auth, the set of shared components and their behavioural rules (confirm, dialogs, notifications, empty/loading/error states, copy) — and writes every file itself.

### 4.1 Reuse as-is

From the reference, nothing is reused as-is. Reused as-is from **QuizMate itself** or from open-source packages:

| Source | Target | Notes |
|---|---|---|
| Existing shadcn component usage and behaviour in `frontend/src/components/ui/` | Migration baseline for `frontend/src/shared/ui/<component>/` | Trace props, keyboard interactions and consumers before substituting Astryx. Retain temporary fallbacks for gaps during migration |
| `lucide-react` | `frontend/src/shared/icons/` (re-export of the icons QuizMate uses) | Already in use; one icon set |
| Inter font (already used) | `@fontsource/inter` | Same font, self-hosted instead of Google Fonts; no visual change |
| `tw-animate-css` | `frontend/src/styles/tailwind.css` | Drop-in Tailwind 4 successor of `tailwindcss-animate` with the same class names, so existing animations look the same |
| Current visual design (colours, type, spacing, radii, shadows, motion via `framer-motion`, carousels) | unchanged | D7 |
| Realtime envelope parsing, publish flow, guest token storage, `entity-id.ts` | see §7.3–7.4 | QuizMate logic that already matches V2 |

### 4.2 Adapt (rules re-implemented in QuizMate)

| Reference rule (source read) | Target | Adaptation |
|---|---|---|
| Rule: no hardcoded design values in features; semantic tokens only (`$REF/AGENTS.md` styling rules, `libs/styles/tailwind/tailwind.css`, rules only) | `frontend/src/styles/theme.css` | **Pixel-identical tokenisation**: name the values QuizMate already renders (brand cyan ramp, the gray/slate neutrals, state colours, the radii and shadows in use) as semantic tokens and replace hardcoded classes with them. Map those values to the Astryx theme. Keep legacy variables while consumers use them |
| Tailwind setup: CSS-only config, one global stylesheet (`libs/styles/tailwind/tailwind.css`, rules only) | `frontend/src/styles/tailwind.css` | Split today's `style.css` into `theme.css` + `tailwind.css`; carousel CSS moves next to its component; unused dark-mode block removed (never toggled, so no visual change) |
| Guardrails (`tools/gates/check-tailwind-guardrails.mjs`, `tools/gates/lib/tailwind-v3-class-rules.mjs`) | `frontend/scripts/check-tailwind.mjs` (written fresh) | Ban hex and raw palette classes in features once tokenised; ban arbitrary colour values |
| Shared component inventory and behaviour (`libs/shared/ui/*`, `$REF/dop/kb/patterns/{dialog,mgmt-table,copy-and-messages}.md`) | `frontend/src/shared/ui/*` | Build QuizMate's shared composites on Astryx with the documented interaction rules |
| Text box with error, select, checkbox with title/description, search box | `shared/forms/form-field.tsx`, `shared/ui/search-box/` | Behaviour only: error text under the field, required marker, debounced search with clear button; built from existing `input`, `select`, `checkbox` |
| Popup container, form layout | `shared/ui/form-dialog/` | One `FormDialog` (title, body, Cancel/Submit footer, submit disabled while invalid or saving, unsaved-changes prompt) on an Astryx dialog primitive |
| Confirm popup | `shared/ui/confirm-dialog/` | Reference behaviour on the existing `alert-dialog` look: danger variant, typed-name and **replacement picker** variants; `onConfirm` may return a promise and the dialog stays open with a loading button until it resolves |
| Popover, action menu, tooltip, breadcrumb | Astryx primitives where they cover the current behaviours | row action menus use one `RowActions` composite |
| Routed tabs (`$REF/dop/kb/patterns/routed-tabs.md`) | `shared/ui/routed-tabs/` | Tabs bound to child routes, in the current look |
| Empty placeholder, load panel, skeleton loader, defer-load-error | `shared/ui/{empty-state,loading,load-error}/`, existing `skeleton` | One `EmptyState` (none yet vs no results), one `PageLoader`, one `LoadError` (error boundary fallback, modes page/inline/toast), built from the current loaders, skeletons and alert styles |
| Table (custom-app scope) | `shared/ui/data-table/` on Astryx table primitives | `columns` config, `isLoading` with skeleton rows, empty slot, `onRowClick`; no grid library |
| Notification helper | `shared/notify/notify.ts` | `notify.success/error/info/warning` over react-hot-toast; keeps today's toast style and position; adds dedupe by message id |
| API interceptor | `shared/api/http-client.ts` | 401 → clear session, redirect to `/login?returnUrl=…`; 403 → toast (route-level 403 → Forbidden page); normalise to `ApiError` (ProblemDetails aware) |
| Error handler | `app/app-error-boundary.tsx` | Reload on chunk-load failure; log; no toast |
| Session store, auth guards, can-login guard, can-deactivate | `shared/auth/` (`useSession`, `RequireAuth`, `RequireGuest`, `RequireRole`), `shared/hooks/use-unsaved-changes.ts` | Session is the `GET auth/me` query; guards are layout routes |
| Permission utility | `shared/auth/permissions.ts` | QuizMate has two roles; `hasRole('Admin')` + per-record checks (`owner.id === currentUser.id`); no permission matrix |
| Endpoint dictionaries | `config/api-endpoints.ts` | One const per backend area; route templates match `kb/api/catalog.json` |
| Repository + service + mapper | `features/<f>/api/<f>.api.ts` + `features/<f>/mappers/` | No abstract class / DI: a module of typed functions is the repository; mappers only where a view model differs from the response |
| Signal store + `runRequest` + request status | `features/<f>/hooks/<f>.queries.ts` (TanStack Query) + `use<F>State` (`useReducer` with a `createInitialState` factory) | Server state in Query (status replaces `RequestStatus`); UI state in a reducer; global `onError` fallback replaces `report` |
| Container/view split, file suffixes, plural folders, `index.ts`/`lazy.ts` | §6, §12 | Same names; `.tsx` |
| Layer boundaries `@nx/enforce-module-boundaries` | per-folder `no-restricted-imports` in `frontend/eslint.config.js` | Same direction rules, without Nx |
| Prettier settings | `frontend/.prettierrc` | Tabs (4), single quotes, 100 columns |
| App shell (`$REF/libs/remote-layout/**`, organisation only) | `layouts/app-layout/` | Today's Navbar and collapsible sidebar, moved and cleaned up, same look; padding decided by layout, not by a hardcoded path list |
| Status pages | `layouts/pages/{not-found,forbidden}.page.tsx` | Existing Not Found page; Forbidden added in the same style |

### 4.3 Replace

| Reference element | Replacement | Why |
|---|---|---|
| DevExtreme widgets and theme | Astryx components and a QuizMate theme | React-compatible foundation |
| NgXs / NgRx Signal Store | TanStack Query + `useReducer` | React; Query already in use and gives caching the reference lacks |
| RxJS interceptors / `runRequest` | axios interceptors + Query `onError` | React |
| Refresh-token interceptor | none | V2 has no refresh token (7-day access JWT, security-stamp revocation) |
| Desktop-only + mobile landing | Responsive: desktop-first for authoring/admin, mobile-first for join/participate | QuizMate participants join from phones via QR |
| Reference visual language (tokens, icons, component looks) | QuizMate's current look | D1, D7 |
| Angular `@defer` | `React.lazy` + `Suspense` + error boundary | React |

### 4.4 Exclude

Tenants, subscriptions, onboarding and payment flows; Custom App v1/v2 branching; Module Federation leftovers and component-loader maps; AG Grid and its guardrails; DevExtreme theme split and its gates; websocket session ports and cross-tab token broadcast; the backend-served admin navigation; ngx-permissions; the reference's `dop/` KB tooling and lazy-chunk budget analysis; legacy SCSS (`$REF/libs/styles/core/**`), bootstrap leftovers, legacy `font-size-*`/`line-height-*`/`border-radius-*` utilities.

---

## 5. Proposed frontend architecture

### 5.1 Layers

```
config → lib → shared/{api,auth,notify,forms,hooks,types} → shared/ui → features → layouts → app
styles (CSS only, imported once by app)
```

| Layer | May import | Mirrors reference |
|---|---|---|
| `config/` | nothing in `src` | `type:configuration` |
| `lib/` (pure utilities) | `config` | `type:utils` |
| `shared/{api,auth,notify,forms,hooks,types,icons}` | `config`, `lib`, each other (no cycles) | `type:common` + shared data-state |
| `shared/ui/` | `config`, `lib`, `shared/icons`, `shared/ui` | `type:ui` — no API, auth or feature imports |
| `features/<f>/` | everything above; another feature only through its `index.ts` | `type:feature` |
| `layouts/` | everything above | shell |
| `app/` | everything | app |

Enforced with per-folder `no-restricted-imports` rules in `frontend/eslint.config.js` (Appendix A.9). A `shared/ui` component used by one feature only moves into that feature (reference rule: shared must be shared).

### 5.2 Request and state flow

```
view (props in, callbacks out)
  ↑
container  ── useXQuery / useXMutation (features/<f>/hooks/<f>.queries.ts)
  │               └── <f>Api (features/<f>/api/<f>.api.ts) ── httpClient (shared/api)
  │                                                      └── realtimeClient (shared/api/realtime)
  ├── useXState (UI state reducer, createInitialState factory)
  └── notify / ConfirmDialog / FormDialog (shared)
```

- **Server state**: TanStack Query only. Query keys come from a per-feature factory (`features/<f>/hooks/<f>.keys.ts`). Mutations invalidate through the factory, never through copied arrays.
- **UI state**: component state or a feature reducer. No React context for server data (removes the ten context wrappers). A context is allowed only to share UI state across a deep tree (the live session screen).
- **Realtime**: one `RealtimeClient` per tab (`shared/api/realtime/realtime-client.ts`) owns the SignalR connection, `WsConnected` id, reconnection and re-subscription callbacks. Features subscribe with `useRealtime(channel, codes, handler)` and write into the Query cache (`setQueryData`) so views read one source.
- **Errors**: `httpClient` turns every failure into `ApiError { status, title, message, code?, fieldErrors?, publishErrors?, retryAfter? }`. Query's global `onError` notifies unhandled errors once; forms map `fieldErrors` to fields.

### 5.3 Auth model

- Access token in `localStorage` (unchanged storage key `token`, now stored as a plain string — §10). Guest tokens in `sessionStorage`, scoped by session id (existing logic kept).
- `useSession()` = `GET auth/me` query; `login`/`register`/`changePassword` set the token and seed the session cache from the response (`UserResponse` already contains the user).
- Route guards as layout routes: `RequireAuth` (redirect to `/login?returnUrl=`), `RequireGuest` (login/register when signed in → `/home`), `RequireRole role="Admin"` (→ Forbidden page).
- `httpClient` picks the token: guest token for the participate flow's endpoints (`UserOrGuestSession` routes), user token elsewhere.

### 5.4 UI in code

- **Keep QuizMate's visual identity** (D7). `styles/theme.css` names the values the app already renders. Coordinate Astryx and Tailwind stylesheet layers in the frontend entry.
- Features use semantic token classes and `shared/ui` components only; raw palette and hex classes are banned in features once a screen is migrated (check script).
- V2 uses Astryx through `shared/ui`. Composite components (`FormDialog`, `ConfirmDialog`, `EmptyState`, `LoadError`, `DataTable`, `RowActions`, `SearchBox`, `RoutedTabs`) carry the reference's behavioural rules.

---

## 6. Proposed folder structure

```
frontend/
  scripts/
    check-tailwind.mjs           class guardrails
  src/
    app/
      app.tsx                    providers: QueryClient, Router, Toaster, ErrorBoundary
      router.tsx                 route tree, lazy feature routes
      query-client.ts            defaults + global onError
      app-error-boundary.tsx
    config/
      env.ts                     VITE_API_URL, derived hub URL (one fallback)
      api-endpoints.ts           endpoint dictionaries per backend area
      app-routes.ts              frontend path constants and builders
    lib/
      cn.ts  query-string.ts  server-date.ts  entity-id.ts  format.ts
    styles/
      theme.css  tailwind.css
    shared/
      api/
        http-client.ts  api-error.ts  problem-details.ts  paging.ts
        realtime/  realtime-client.ts  realtime-codes.ts  use-realtime.ts
      auth/
        token-storage.ts  guest-token-storage.ts  session.queries.ts  use-session.ts
        require-auth.tsx  require-guest.tsx  require-role.tsx  permissions.ts
      notify/      notify.ts  toaster.tsx
      forms/       form-field.tsx  use-api-form-errors.ts  zod-messages.ts
      hooks/       use-debounced-value.ts  use-media-query.ts  use-unsaved-changes.ts
      types/       paging.ts  ids.ts  enums.ts (backend enum string unions)
    test/          setup.ts (Vitest + jest-dom matchers)
      icons/       index.ts (re-exports the lucide icons QuizMate uses, one place to swap the set)
      ui/          Astryx-backed primitives (button, input, textarea, select, checkbox,
                   radio-group, dialog, alert-dialog, popover, dropdown-menu, tooltip, tabs, table,
                   skeleton, badge, card, avatar, progress, breadcrumb, …)
                   + composites: form-dialog/ confirm-dialog/ empty-state/ load-error/ page-loader/
                   data-table/ pagination/ row-actions/ search-box/ routed-tabs/ tag-input/
    layouts/
      app-layout/   app-layout.tsx  navigation-rail.tsx  app-header.tsx
      auth-layout/  play-layout/   (full-screen, mobile-first: join, participate, host screen)
      public-layout/ (landing)
      pages/        not-found.page.tsx  forbidden.page.tsx
    features/
      <feature>/
        api/            <feature>.api.ts
        models/         request/ response/ view/
        mappers/        <feature>.mapper.ts         (only when view ≠ response)
        hooks/          <feature>.keys.ts  <feature>.queries.ts  use-<feature>-state.ts
        containers/     <name>.container.tsx  (one per page or dialog with behaviour)
        views/          <name>.view.tsx      (presentational)
        configurations/ messages.const.ts  <name>.const.ts
        utils/          <name>.utility.ts
        <feature>.routes.tsx
        index.ts        public API (types other features may use)
        lazy.ts         route elements for React.lazy
```

Feature folders (proposed, glossary terms): `account` (login, register, settings), `discover`, `categories` (browse), `category-management` (admin), `quizzes` (browse, detail, take, results), `quiz-studio` (draft, AI draft, publish), `library` (authoring quizzes, saved quizzes, result history, hosted sessions), `leaderboards`, `reviews`, `quiz-sessions` (host, join, participate, session report), `landing`.

`src/pages/`, `src/components/`, `src/api/`, `src/services/`, `src/types/`, `src/utils/`, `src/hooks/` disappear (§7).

---

## 7. File-level migration plan

Paths starting with `frontend/` are QuizMate files. Other paths are under `$REF` and name the **rule source** a QuizMate file re-implements (provenance only; the spec is [Appendix A](#appendix-a-implementation-specification)); nothing is copied from them (D1). "Build" means written in QuizMate.

### 7.1 Styles and tokens

| Rule source | Target | Action |
|---|---|---|
| "No hardcoded design values" (`$REF/AGENTS.md`, rules only) | `frontend/src/styles/theme.css` | Build: semantic tokens whose values equal what the app renders today (brand cyan ramp, neutrals, state colours, radii, shadows). Map to the Astryx theme and retire legacy variables after their last use |
| CSS-only Tailwind setup in `libs/styles/tailwind/tailwind.css` (rules only) | `frontend/src/styles/tailwind.css` | Build: today's `@import`, `@theme inline`, base layer from `style.css`; `tw-animate-css` instead of `tailwindcss-animate`; unused `.dark` block dropped |
| — | carousel CSS from `frontend/src/style.css` | Move next to `features/landing` carousel component; replace v3 `theme()` calls with CSS variables of the same value |
| `tools/gates/check-tailwind-guardrails.mjs`, `tools/gates/lib/tailwind-v3-class-rules.mjs` (rules only) | `frontend/scripts/check-tailwind.mjs` | Build: no hex or raw palette classes in migrated features |
| — | `frontend/src/style.css` | **Delete** after the split |
| — | `frontend/components.json` | Keep during coexistence and remove after the last shadcn consumer migrates |

### 7.2 Shared UI

Expose supported Astryx primitives through `frontend/src/shared/ui/<name>/` and build QuizMate composites there. Compare each replacement against the callers of the current component. The first column names the reference behaviour to re-implement.

| Behaviour source (`libs/shared/ui/…`, rules only) | Target composite (`frontend/src/shared/ui/…`) | Replaces |
|---|---|---|
| `dialog/src/lib/form-layout/`, `popup-container/` | `form-dialog/` | ad-hoc dialog bodies in `CategoryFormDialog`, settings and studio dialogs |
| `dialog/src/lib/confirm-popup/` | `confirm-dialog/` | `take-quiz/.../ConfirmationModal.tsx`, `library/quiz-card/QuizDeleteDialog.tsx`, `CategoryDeleteDialog.tsx` |
| `empty-placeholder/` | `empty-state/` | `NoQuizzesFound`, `participants/EmptyRow` |
| `loading/` (defer-load-error, progress loading) | `load-error/`, `page-loader/` | `ErrorState`/`LoadingState` copies in `participant/`, `join/`, `quiz-session/`; `components/shared/components/loaders/*` |
| `libs/remote-custom-app/shared/table/src/lib/components/table/` | `data-table/` | hand-built tables in admin categories and session report |
| — | `pagination/` | `components/shared/components/Pagination*` (moved) |
| `dialog/src/lib/action-menu-popover/` | `row-actions/` | per-feature dropdown menus |
| `search-text-box/` | `search-box/` | `components/shared/hooks/useDebounce.ts` users |
| `input/src/lib/components/text-box/` error display | `shared/forms/form-field.tsx` | `components/ui/form.tsx` usage spread across forms, `ErrorMessage.tsx`, `FormError` |
| `input/src/lib/components/multi-text-input/` | `tag-input/` | studio tag field |
| `$REF/dop/kb/patterns/routed-tabs.md` | `routed-tabs/` | tab switching by state in library and quiz detail |
| — | — | **Delete** unused primitives: `carousel.tsx` (0 imports); `command.tsx` only if `select` with search replaces its two users without visual change, otherwise keep |
| — | feature duplicates | Merge the three `QuizCard`s and the duplicated `ScoreBadge` into one each, keeping the current look |

### 7.3 Infrastructure

| Source | Target | Replaces |
|---|---|---|
| `apps/hosts/<host>/src/apps/configurations/app-interceptor/` (API interceptor) | `frontend/src/shared/api/http-client.ts`, `api-error.ts`, `problem-details.ts` | `frontend/src/api/index.ts`, `features/auth/utils/index.ts` error parsing, `sessionApi.ts` status mapping |
| `libs/shared/configuration/<api-entry>/src/lib/endpoint/*.ts` | `frontend/src/config/api-endpoints.ts` | string literals across `src/api/*`, `features/*/api/*` |
| `apps/hosts/<host>/src/apps/configurations/app-error-handler/` | `frontend/src/app/app-error-boundary.tsx` | — |
| `libs/shared/utils/helper-classes/src/lib/notification.helper.ts` | `frontend/src/shared/notify/` | direct `toast()` calls; `<Toaster>` in `layouts/MainLayout.tsx` |
| `libs/shared/data-access/session-state/src/lib/store/session.store.ts`, `.../guards/auth.guard.ts`, `libs/shared/common/guard/src/lib/` | `frontend/src/shared/auth/*` | `features/auth/contexts/AuthContext.tsx`, `features/auth/hooks/*`, `components/auth/AuthenticatedApp.tsx`, `layouts/ProtectedRoute.tsx`, `utils/local-storage.ts` |
| `libs/shared/utils/permission/src/lib/permission.utility.ts` | `frontend/src/shared/auth/permissions.ts` | inline `role.toLowerCase() === 'admin'` checks |
| `libs/shared/utils/base-classes/src/lib/has-dirty-check.component.ts` | `frontend/src/shared/hooks/use-unsaved-changes.ts` | — |
| `libs/shared/utils/observables/src/lib/run-request.ts` | `frontend/src/app/query-client.ts` (global `onError`) | — |
| `libs/remote-layout/features/src/lib/{header,navigation-bar,user-profile}` | `frontend/src/layouts/app-layout/*` | `layouts/HomeLayout.tsx`, `layouts/MainLayout.tsx`, `components/shared/components/{Navbar,sidebar}/*` |
| `libs/remote-layout/page/src/standalone-components/{page-not-found,access-denied}` | `frontend/src/layouts/pages/*` | `pages/NotFoundPage.tsx` |
| — | `frontend/src/shared/api/realtime/*` (Build; reference websocket is AWS-specific) | `services/signalr/hubs/*`, connections in `useQuizLeaderboard.ts` and `services/quizPublisher.ts`, `hooks/core/*`, `hooks/deprecated/*` |
| — | `frontend/src/lib/server-date.ts` (Build) | ad-hoc `new Date(...)` |
| — | `frontend/src/app/{app,router,query-client}.tsx` | `src/main.tsx` providers, `src/App.tsx` |

### 7.4 Features (QuizMate → QuizMate)

| Current | Target | Notes |
|---|---|---|
| `pages/admin/CategoryManagementPage.tsx`, `features/categories/components/admin/*`, `features/categories/hooks/*` (admin parts) | `features/category-management/**` | Reference feature (§11) |
| `pages/auth/*`, `features/auth/**`, `pages/home/SettingsPage.tsx`, `features/settings/**` | `features/account/**` | Fix login/register shapes |
| `pages/home/HomePage.tsx`, `features/discover/**` | `features/discover/**` | — |
| `pages/home/categories/*`, `features/categories/**` (browse), `features/filters/hooks/useFilter.ts` | `features/categories/**` | Filters move to URL search params |
| `pages/home/quizzes/{QuizzesPage,AllQuizzesPage,QuizDetailPage,TakeQuizPage,QuizResultsPage}.tsx`, `features/quizzes/components/{quiz-card,quiz-detail,take-quiz,quiz-results,quizzes}/**`, `contexts/{QuizzesContext,TakeQuizContext,QuizResultsContext}.tsx`, `src/api/{quiz,result}.ts` (read/solo parts) | `features/quizzes/**` | One `QuizCard` view |
| `pages/home/quizzes/{CreateQuizPage,EditQuizPage}.tsx`, `features/quizzes/components/quiz-studio/**`, `AIQuizDialog.tsx`, `services/quizPublisher.ts`, `src/api/quiz.ts` (draft/publish/upload parts) | `features/quiz-studio/**` | RHF + zod form with field-level errors; keep autosave and publish logic |
| `features/quizzes/components/quiz-form/**`, `features/quizzes/schemas/quizFormSchema.ts`, `contexts/QuizFormContext.tsx`, `components/shared/components/Navbar/CreateQuizForm*` | — | **Delete** (legacy multi-step form) |
| `pages/home/LibraryPage.tsx`, `features/library/**` | `features/library/**` | Single API module |
| `src/api/leaderboard.ts`, `features/quizzes/hooks/useQuizLeaderboard.ts` | `features/leaderboards/**` | Uses the shared realtime client |
| — | `features/reviews/**` | New, if in scope |
| `pages/home/quizzes/{HostQuizPage,JoinQuizPage,ParticipateQuizPage,QuizSessionReportPage}.tsx`, `features/quizzes/components/{quiz-session,join,participant}/**`, `features/quizzes/hooks/{core,host,participant,session}/**`, `contexts/HostQuizContext.tsx`, `features/quizzes/api/sessionApi.ts`, `features/quizzes/utils/guestSessionStorage.ts`, `features/quizzes/types/quizSession.ts` | `features/quiz-sessions/**` | Participants keyed by `participantId`; REST fallback for results |
| `pages/LandingPage.tsx`, `features/landing/**`, `types/testimonials.ts`, `components/shared/components/EmblaCarousel/*` | `features/landing/**` | Restyle; carousel replaced by CSS scroll-snap |
| `src/types/*` | each feature's `models/response/` | Types live with their feature |

### 7.5 Delete outright

`features/quizzes/hooks/deprecated/*`, `layouts/ProtectedRoute.tsx`, `components/shared/components/BackButton.tsx`, `features/quizzes/components/quiz-results/NextSteps.tsx`, `features/quizzes/components/participant/QuestionTransition.tsx`, `features/quizzes/components/quiz-card/CreateQuizModal.tsx`, `features/categories/components/category-detail/ViewMode.tsx`, `features/quizzes/contexts/participant/TakeQuizContext.tsx`, `src/api/user.ts`, unused API functions (`getPopularCategories`, `getRecentlyAddedCategories`, `getQuizById`, `updateQuiz`), `frontend/README.md` (Vite template; replaced in Phase 9).

---

## 8. Dependency migration plan

Versions verified in `frontend/package.json` and `$REF/package.json` on 2026-12-10.

| Package | Now | Plan | Why |
|---|---|---|---|
| `react`, `react-dom` | 18.3 (types 19) | **19.x** | Types already 19; Radix, React Query, RHF and React Router 7 support 19; removes the type/runtime mismatch |
| `vite`, `@vitejs/plugin-react-swc` | 6.2 / 3.8 | keep (minor bump allowed) | — |
| `typescript` | 5.7 | keep (5.x) | — |
| `tailwindcss`, `@tailwindcss/vite` | 4.0.9 | **4.x latest** | Bug fixes since 4.0; same major as the reference |
| `tailwind-merge`, `clsx`, `class-variance-authority` | 3 / 2 / 0.7 | keep | `cn` + `cva` class maps |
| `@astryxdesign/cli` | 0.7.22 in `frontend/tools/astryx` | keep aligned with the chosen Core release | Separate tooling package for Node.js 22.13+ |
| `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex` | — | add after React 19 | Pin Core and theme to matching releases and satisfy the published StyleX peer range |
| `@radix-ui/react-*` (14 packages) | various | retire unused packages after migration | Retain while shadcn or other importers need them |
| `@tanstack/react-query` | 5.69 | keep | Server state |
| `axios` | 1.8 | keep | `httpClient` |
| `react-hook-form`, `@hookform/resolvers`, `zod` | 7 / 4 / 3 | keep (zod 3) | Forms; zod 4 later, not part of this migration |
| `react-router-dom` | 7.2 | keep (or `react-router` 7 package) | Data router for layout guards |
| `@microsoft/signalr` | 8 | keep | Realtime |
| `qrcode.react` | 4 | keep | Join QR |
| `react-hot-toast` | 2.5 | keep, wrapped by `shared/notify` | Already present; reference behaviour fits |
| `@fontsource/inter` | — | **add** (optional) | Same Inter font, self-hosted instead of Google Fonts |
| `lucide-react` | 0.477 | keep (bump to current) | Sole icon set (D1) |
| `framer-motion` | 12 | keep | Current animations stay (D7) |
| `embla-carousel-react` | 8 | keep; drop the unused shadcn `carousel.tsx` | Current carousels stay (D7) |
| `cmdk` | 1.1 | keep unless its two users move to `select` without visual change | D7 |
| `tailwindcss-animate` | 1.0 | **replace** with `tw-animate-css` | v3 plugin; Tailwind 4 successor |
| `@headlessui/react`, `react-tooltip`, `uuid`, `date-fns` | — | **remove** | 0 imports (verified) |
| `terser` | 5 | **remove**; default esbuild minify | Simpler build |
| `prettier` | 3.5 | keep + `.prettierrc` | Reference settings |
| `eslint-plugin-import-x` | — | **not added** (Phase 2) | Every cross-layer import uses the `@/` alias, so core `no-restricted-imports` enforces the boundaries without an import resolver |
| `eslint-plugin-react` | installed, unused | configure or remove | — |
| `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom` | — | **add** | Foundation tests (§13 Phase 9) |

Net: 4 unused runtime dependencies removed (`@headlessui/react`, `react-tooltip`, `uuid`, `date-fns`), `tailwindcss-animate` swapped for `tw-animate-css`, `terser` dropped. Astryx replaces the shadcn/ui component layer incrementally.

---

## 9. Backend V2 integration plan

Source of truth: `kb/api/catalog.json` and `kb/api/dtos.json` (`python3 tools/kb.py search|show`), controllers in `backend/QuizMate.Api/Controllers/`, DTOs in `backend/QuizMate.Contracts/`.

### 9.1 Cross-cutting rules the foundation implements once

| Rule (verified) | Implementation |
|---|---|
| ProblemDetails `{type,title,status,detail,traceId}`; `ValidationProblemDetails.errors: {field: string[]}`; extension `code` (`DuplicateEmail`/`DuplicateUserName`); publish `errors: [{questionIndex, field, message}]`; 429 + `Retry-After` | `shared/api/problem-details.ts` → `ApiError`; status → message table in `shared/api/api-error.ts`; never branch on `detail` text |
| Paging `?page&pageSize` (max 100) → `{items,totalCount,page,pageSize}` | `shared/types/paging.ts`, `shared/ui/pagination`, `lib/query-string.ts` |
| Every entity id is `int`; `guestId` Guid; `draftVersion` uint; slugs, join codes, `publicId` strings | `shared/types/ids.ts`; `lib/entity-id.ts` (existing logic) |
| Enums as member-name strings; realtime `messageContentType` numeric and frozen | `shared/types/enums.ts`, `shared/api/realtime/realtime-codes.ts` |
| Create → 201 + id; update/transition → 200 + id; delete/void → 204; listed exceptions return payloads | Mutations invalidate or refetch; never read an entity from a write response unless the endpoint is in the exception list |
| Dates without offset | `lib/server-date.ts` treats an offset-less ISO string as UTC; also raise a backend task to emit UTC with `Z` (§15) |
| One access JWT (7 days), no refresh, revocation by security stamp → 401 | 401 clears the session and redirects; change-password stores the new token |
| `Ws-Connection-Id` header on join, answers, host actions, publish, leaderboard subscription | `httpClient` adds it when the realtime client is connected; endpoints that require it wait for `WsConnected` |
| Hub `/hubs/websocket`, token via `?access_token=`, only `ReceiveMessage`, channels `NotifyConnectionId`/`QuizSessionHub`/`QuizLeaderboardHub`/`QuizPublishHub` | `shared/api/realtime/realtime-client.ts`; on reconnect, re-run registered `onReconnected` callbacks (re-join session, re-subscribe leaderboard) |

### 9.2 Per area

| Area | Endpoints the frontend uses | Feature | Notes |
|---|---|---|---|
| account | `GET/PUT auth/me`, `POST/DELETE auth/me/avatar`, `POST auth/register`, `POST auth/login`, `POST auth/me/change-password` | `account` | Seed session from the login response; handle 429 on login with `Retry-After` |
| categories | `GET categories`, `GET categories/by-slug/{slug}`, `GET categories/featured|popular|recently-added` | `categories`, `discover` | — |
| categories (admin) | `GET categories/management`, `POST categories`, `PUT categories/{id}`, `POST {id}/toggle-featured`, `POST {id}/toggle-active`, `PATCH categories/display-order`, `DELETE {id}?reassignToCategoryId=` | `category-management` | §11 |
| quizzes (read) | `GET quizzes`, `GET quizzes/by-slug/{slug}`, `GET quizzes/by-category-slug/{slug}` | `quizzes`, `categories` | Send only supported filters |
| quizzes (authoring) | `GET quizzes/{id}/draft`, `POST quizzes/drafts`, `PUT quizzes/{id}/draft`, `POST {id}/publish?expectedDraftVersion=`, `GET {id}/publish-trackings/{trackingId}`, `POST {id}/archive|reactivate|duplicate`, `PATCH {id}/visibility`, `DELETE {id}`, `POST/DELETE quizzes/thumbnails`, `POST/DELETE quizzes/question-images`, `POST quizzes/generate-draft` | `quiz-studio`, `library` | Keep the id maps from `SaveQuizDraftResponse`; 409 on stale draft version → reload prompt; AI call gets a 45s timeout and 429 message; drop `POST quizzes` (create+publish) in favour of draft + publish |
| saved quizzes | `GET saved-quizzes`, `POST saved-quizzes/{id}/toggle`, `GET saved-quizzes/{id}/status`, `GET quizzes/mine` | `library`, `quizzes` | — |
| results | `POST results` (with `publishedId`), `GET results/{id}`, `GET results/mine` | `quizzes`, `library` | — |
| leaderboards | `GET quizzes/{id}/leaderboard?top=`, `POST/DELETE .../subscription` | `leaderboards` | Render only when signed in |
| reviews | six routes under `quizzes/{quizId}/reviews` | `reviews` | If in scope |
| quiz sessions | `POST quiz-sessions`, `GET {id}`, `GET by-join-code/{code}`, `POST {id}/guest-tokens`, `GET mine`, `GET {id}/results`, `GET {id}/report`, `POST {id}/join|start|advance-question|end|close|answers` | `quiz-sessions`, `library` | Participants keyed by `participantId`; guest flow unchanged (§3); late joiners use `currentQuestion` from join |

### 9.3 Contract change process

A backend change that alters a contract follows `skills/quizmate-backend-change/SKILL.md`; the frontend side updates `config/api-endpoints.ts`, the feature's `models/` and, for realtime, `realtime-codes.ts` in the same PR. Generating TypeScript types from `kb/api/dtos.json` is a candidate follow-up, not part of this plan.

---

## 10. Breaking changes inventory

| # | Change | Who notices | Mitigation |
|---|---|---|---|
| B1 | **QuizMate visual identity retained** (D7). Review visible changes from the component migration against the baseline | Nobody | Before/after screenshots of every route in Phase 3 and per feature PR in Phase 7 |
| B2 | Hardcoded palette classes (`cyan-*`, `gray-*`, `slate-*`…) banned in migrated features | Developers | Replaced by semantic tokens of identical value |
| B3 | Unused dark-mode tokens and `.dark` variant removed | Nobody (never toggled) | — |
| B4 | Token stored as a plain string instead of JSON-stringified under `localStorage["token"]` | Signed-in users after deploy | `token-storage.ts` reads both formats once and rewrites; or accept one forced sign-in |
| B5 | Admin route guarded by role at route level; unknown authenticated paths → Not Found | Admins and mistyped URLs | Intended |
| B6 | Legacy multi-step quiz form and navbar "create quiz" dialog removed | Users who created quizzes from the navbar | Navbar "Create" opens Quiz Studio |
| B7 | `POST quizzes` (create + publish immediately) no longer used | — | Draft + publish path only |
| B8 | Participants keyed by `participantId` | Host/participant screens | Fixes guest collisions |
| B9 | React 19 | Developers | Phase 2, before component work |
| B10 | Frontend file layout, imports and naming conventions | Developers, open branches | Freeze frontend feature work on other branches during Phases 3–7, or rebase onto the new layout |
| B11 | Public routes **preserved**: `/join/:joinCode`, `/quizzes/participate/:sessionId`, `/quizzes/:quizSlug`, `/categories/:slug`, `/quiz-sessions/:sessionId/report` | Shared links and printed QR codes keep working | Route paths are not renamed in this migration; `/quizzes/all` and `/categories/all` may merge into their parents with redirects |
| B12 | UI language unified (§15 D2) | Users of mixed-language screens | Copy reviewed in Phase 9 |

---

## 11. Reference feature specification

### 11.1 Choice: Category management (admin)

Route `/admin/categories`. Chosen because it exercises every foundation piece except realtime, and because it maps one-to-one onto the reference exemplar `$REF/libs/remote-custom-app/features/role-management` (management table + filter + create/edit dialog + destructive confirm with **required replacement**, which matches `DELETE categories/{id}?reassignToCategoryId=`). Realtime gets its own pattern card from the quiz-sessions migration in Phase 7.

### 11.2 Behaviour (from V2 contracts, verified)

| Capability | Endpoint | UI |
|---|---|---|
| List | `GET categories/management` (`search`, `parentCategoryId`, `isActive`, `isFeatured`, `page`, `pageSize`) | Search box (debounced) + filter popover (status, featured, parent) + table + pagination; filters in URL search params |
| Create | `POST categories` → 201 id | Primary button opens `FormDialog`; fields name, description, parent, colour preset, icon, image, display order |
| Edit | `PUT categories/{id}` → id | Row action opens the same dialog prefilled |
| Toggle featured | `POST categories/{id}/toggle-featured` → id | Row switch; optimistic update with rollback |
| Toggle active | `POST categories/{id}/toggle-active` → `{id,isActive}` | Row switch |
| Reorder | `PATCH categories/display-order` → 204 | Move up/down actions (drag-and-drop is a later enhancement) |
| Delete | `DELETE categories/{id}?reassignToCategoryId=` → 204 | `ConfirmDialog` danger; when `requiresQuizReassignment`, the replacement picker is required and lists other active categories |

States: skeleton rows while loading; **none yet** empty state with "Create category" action; **no results** empty state when search/filter narrows to zero; error state with retry when the list request fails; 403 → Forbidden page via `RequireRole`. Feedback: success toasts per action; ProblemDetails 409 (duplicate name) shown under the name field; 400 validation errors mapped to fields; other errors toast once.

### 11.3 Files

```
features/category-management/
  api/category-management.api.ts           list, create, update, toggleFeatured, toggleActive, reorder, remove
  models/request/category-list-filter.request.ts
  models/request/save-category.request.ts
  models/response/category.response.ts       CategoryResponse
  models/view/category-filter.model.ts       URL ⇄ filter
  mappers/category-form.mapper.ts            response ⇄ form values ⇄ request
  hooks/category-management.keys.ts
  hooks/category-management.queries.ts       useCategoryList, useSaveCategory, useToggleCategoryFeatured, …
  hooks/use-category-management-state.ts     dialog targets (create/edit/delete), createInitialState
  containers/category-management.container.tsx   page: toolbar, table, dialogs
  containers/category-form.container.tsx         dialog: RHF + zod, submit, server errors
  views/category-table.view.tsx
  views/category-filter-popover.view.tsx
  views/category-form.view.tsx
  views/category-row-actions.view.tsx
  configurations/messages.const.ts           every visible string
  configurations/category-table-columns.const.ts
  configurations/category-form.schema.ts     zod schema, messages from messages.const.ts
  category-management.routes.tsx             path + RequireRole
  index.ts
  lazy.ts
```

### 11.4 What it proves (acceptance)

- No string literal in containers or views; no palette or hex class; no direct `axios`, `toast` or `localStorage` use.
- Query keys and invalidation only through `category-management.keys.ts`.
- Delete flow keeps the dialog open with a loading button until the request resolves, then closes and toasts.
- Server-side duplicate name appears under the field.
- The feature can be deleted by removing its folder and one line in `app/router.tsx`.
- Documented as the frontend exemplar in the feature guidelines (§12) and in `frontend/AGENTS.md` (Phase 9).

---

## 12. Feature development guidelines

These become `frontend/AGENTS.md` and a `skills/quizmate-frontend-feature/SKILL.md` in Phase 9. Detailed rules: [Appendix A](#appendix-a-implementation-specification).

1. **Name first.** Use the [glossary](../glossary.md) term for folders, types, routes and copy. Add a term there before using a new one.
2. **Start from the exemplar.** Copy the shape of `features/category-management`; delete what the feature does not need.
3. **Contract from the backend.** Read the endpoint with `python3 tools/kb.py show <operationId>`; write `models/request` and `models/response` to match `kb/api/dtos.json`. Add the route to `config/api-endpoints.ts`.
4. **API module = repository.** Functions in `api/<f>.api.ts` call `httpClient` only; they return response models and never touch the UI.
5. **Server state in Query.** Keys from `<f>.keys.ts`; one hook per query or mutation in `<f>.queries.ts`; invalidate through the key factory; optimistic updates only for toggles.
6. **UI state in a reducer** with a `createInitialState()` factory; never mutate state values.
7. **Containers compose, views render.** Containers call hooks, open dialogs, notify; views receive props and emit callbacks, contain no hooks except local UI state, and never import from `api/` or `hooks/`.
8. **Shared UI only.** Build screens from `shared/ui`; never style raw elements to imitate a shared component. Missing component → add it to `shared/ui` in the current style, or keep it in the feature until a second consumer exists.
9. **Tokens only.** Semantic token classes in features; no hex, no palette ramps, no arbitrary px for colour, radius or shadow.
10. **Copy in `messages.const.ts`.** No literal strings in JSX; never invent copy for a product screen without agreement; success "<Action> <object> succeeded" pattern; backend message first for business errors, local fallback otherwise.
11. **Forms**: RHF + zod schema in `configurations/`; `FormField` wrappers; submit disabled while invalid or saving; `useApiFormErrors` maps `fieldErrors` and known `code`s to fields.
12. **States**: every list renders loading (skeleton), none yet, no results and error; every page is wrapped by the route-level error boundary.
13. **Permissions**: route guards for role; per-record checks from response data (`owner.id`); the backend refusal is always surfaced.
14. **Realtime**: subscribe through `useRealtime`; write pushes into the Query cache; register a reconnect callback when the server-side subscription must be renewed.
15. **Accessibility**: every interactive element has an accessible name; icon buttons require `ariaLabel`; tests locate by role and name.
16. **Lazy routes** through `lazy.ts`; other features import only from `index.ts`.
17. **No silent failures.** A request outside TanStack Query either rethrows, reports through `notify.error`, or carries a comment saying why the failure is safe to ignore; `.catch(() => {})` alone is not allowed (A.8 rule 6).
18. **One validator per rule set.** When the client checks something the backend also checks (publish readiness), the rules live in one pure function; the UI renders its result and the backend's `errors[]` the same way, and the backend's answer is final.
19. **Verify by flow and role.** A feature that changes a user flow adds or updates its rows in `frontend/VERIFICATION.md` (one row per criterion and per role, with the text actually seen).
20. **UI review before handoff.** Apply the [frontend UI review workflow](../kb/architecture/frontend-ui-review.md) to the affected screens and interactions. Use the existing design and user flows as the baseline for migration work.

---

## 13. Phased implementation roadmap

Each phase is one or more PRs into `docs/backend-refactor-plan` (or a successor integration branch), in dependency order. The app stays buildable after every PR; the new UI is not released to production before Phase 9.

### Phase 1 — Source code and knowledge base audit

- **Objectives**: establish verified facts (this document) and settle what may be taken from the reference.
- **Scope**: reference KB and source, `frontend/`, V2 backend contracts.
- **Dependencies**: none.
- **Reference sources** (Phase 1 only — the last step that reads the reference repository): `$REF/AGENTS.md`, `$REF/dop/kb/digest.md`, `$REF/dop/kb/patterns/*.md`, `$REF/dop/kb/components/*.json`, `$REF/docs/guidelines/tailwind-v4.md`, `$REF/libs/styles/**`, `$REF/libs/shared/ui/**`.
- **Target files**: `docs/frontend-v2-plan.md`, `docs/adr/0006-frontend-foundation-from-reference-design-system.md`, a row in `AGENTS.md`.
- **Technical decisions**: React stays; **rules only** from the reference, no asset or source copied (D1, decided 2026-12-10); reference not named in this repository.
- **Breaking changes**: none.
- **Risks**: **R1 — accidental copying**: a developer pastes reference values or class strings while re-implementing a rule; mitigated by PR review and by writing QuizMate values first (Phase 3). **R2 — reference drift**: the reference keeps changing; QuizMate follows the rules recorded here, not later reference edits.
- **Acceptance**: plan reviewed and approved; open decisions D2–D6 in §15 answered; reference commit hash recorded in the ADR (kept out of this repository if the hash itself is considered private).

### Phase 2 — Frontend architecture and dependency assessment

- **Objectives**: prepare tooling so foundation work lands on its final base.
- **Scope**: dependencies, lint, format, test runner, folder skeleton, path aliases.
- **Dependencies**: Phase 1.
- **Rules**: Appendix A.9 (Prettier, lint zones, restricted imports).
- **Target files**: `frontend/package.json`, `frontend/package-lock.json`, `frontend/eslint.config.js`, `frontend/.prettierrc`, `frontend/vite.config.ts` (remove unused proxy/terser/`process.env` define, add Vitest config), `frontend/tsconfig.app.json`, empty `src/{app,config,lib,styles,shared,layouts}` skeletons.
- **Technical decisions**: React 19; remove the 0-import dependencies; per-folder `no-restricted-imports` boundaries (errors in V2 folders, warnings in `src/features` until Phase 8); Prettier tabs/single quotes/100; esbuild minify with `drop` of `console`/`debugger` in production (replaces terser).
- **Status (2026-12-10)**: implemented on `feature/frontend-v2`; lockfile regenerated with `npm install --package-lock-only` (Node 20); build, lint and tests not run yet. `tailwindcss-animate` → `tw-animate-css` moves to Phase 3 because it changes `style.css`. `src/lib/utils.ts` is exempt from the `lib` boundary until Phase 4 splits it.
- **Breaking changes**: B9; one formatting commit across `frontend/src` (add it to `.git-blame-ignore-revs`).
- **Risks**: React 19 incompatibility in Radix, embla or framer-motion (verify build).
- **Acceptance**: `npm run build` and `npm run lint` pass; unused dependencies gone; boundary rules active (existing code may be baselined).

### Phase 3 — Astryx UI foundation

- **Objectives**: map QuizMate's tokens to an Astryx theme, integrate Core styles, and build the shared UI foundation.
- **Scope**: §7.1, §7.2.
- **Dependencies**: Phase 2.
- **Rules**: Appendix A.1 (composite specs), A.2 (copy), A.9 (Tailwind check).
- **Target files**: `frontend/scripts/check-tailwind.mjs`, `frontend/src/styles/{theme.css,tailwind.css}`, `frontend/src/shared/icons/index.ts`, `frontend/src/shared/ui/**`, `frontend/components.json` (paths); delete `frontend/src/style.css` and `frontend/src/components/ui/` once imports point to `shared/ui`.
- **Technical decisions**: shadcn primitives and API unchanged; composites carry reference behaviour; tokens equal current values; stock spacing; lucide icons; a `/__ui` development-only route showing every composite and its states.
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. `tw-animate-css` installed, `theme.css` + `tailwind.css` split, Embla CSS extracted, 28 primitives moved to `shared/ui`, all composites + `FormField` + `/__ui` gallery built, `check-tailwind.mjs` passing.
- **Breaking changes**: B1 (none visible), B3.
- **Risks**: a token or composite subtly changes rendering (colour space: shadcn uses oklch, Tailwind palettes in v4 are oklch too — map to the same values); mitigated by screenshot comparison.
- **Acceptance**: before/after screenshots of every route match; every composite renders its states on `/__ui`; no imports from `src/components/ui`.

### Phase 4 — Shared foundation and infrastructure migration

- **Objectives**: app shell, routing, auth, API, errors, notifications, forms, realtime client.
- **Scope**: §7.3.
- **Dependencies**: Phase 3 (layouts use shared UI).
- **Rules**: Appendix A.3 (errors), A.6 (permissions), A.7 (dates), A.8 (state and Query defaults), A.10 (lazy loading and error boundaries).
- **Target files**: `frontend/src/app/*`, `frontend/src/config/*`, `frontend/src/lib/*`, `frontend/src/shared/{api,auth,notify,forms,hooks,types}/**`, `frontend/src/layouts/**`, `frontend/src/main.tsx`.
- **Technical decisions**: §5.2–5.3; data router with layout guards; one realtime connection; `ApiError`; server-date parsing.
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. `config/`, `lib/`, `shared/{api,auth,notify,types}`, `layouts/`, `app/` (`router.tsx`, `query-client.ts`, `app-error-boundary.tsx`, `app.tsx`) built with V1 adapters (`AuthContext`, `src/api/index.ts`); 7 Vitest suites (22 tests) passing.
- **Breaking changes**: B4, B5.
- **Risks**: running old contexts (`AuthContext`, `CategoriesContext`, `QuizzesContext`) beside the new session during migration — keep `AuthContext` as a thin adapter over `useSession()` until Phase 7 ends.
- **Acceptance**: unit tests for `problem-details` → `ApiError`, `server-date`, `token-storage` migration, `query-string`, realtime envelope parsing and reconnection callbacks; guarded routes redirect correctly; a forced 401 clears the session once.

### Phase 5 — Backend V2 integration

- **Objectives**: every contract in §9 typed and reachable from a feature API module.
- **Scope**: endpoint dictionaries, enums, realtime codes, request/response models per feature; fixes in §3.1.
- **Dependencies**: Phase 4.
- **Sources** (QuizMate backend): `kb/api/catalog.json`, `kb/api/dtos.json`, `backend/QuizMate.Domain/Enums/RealtimeEnums.cs`, `backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs`, `backend/QuizMate.Contracts/Common/PagingResult.cs`.
- **Target files**: `frontend/src/config/api-endpoints.ts`, `frontend/src/shared/types/*`, `frontend/src/shared/api/realtime/realtime-codes.ts`, `frontend/src/features/*/api/*.api.ts`, `frontend/src/features/*/models/**`.
- **Technical decisions**: only supported filter parameters; write responses treated as ids; 45s AI timeout; leaderboard only when signed in.
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. Typed request/response models and `httpClient` API modules added for all 9 areas (`account`, `category-management`, `categories`, `quizzes`, `quiz-studio`, `library`, `leaderboards`, `reviews`, `quiz-sessions`).
- **Breaking changes**: B7, B8.
- **Risks**: contracts moving while the frontend migrates — freeze V2 contracts for the duration or follow §9.3.
- **Acceptance**: every frontend call in §9.2 has one typed function; no string endpoint outside `config/api-endpoints.ts`; §3.1 mismatches fixed; `tsc` passes.

### Phase 6 — Reference feature implementation

- **Objectives**: category management per §11; record it as the exemplar.
- **Scope**: §11.3 files; delete the old admin category files.
- **Dependencies**: Phases 3–5.
- **Rules**: §11 and Appendix A.1–A.5, A.8.
- **Target files**: `frontend/src/features/category-management/**`; delete `frontend/src/pages/admin/CategoryManagementPage.tsx`, `frontend/src/features/categories/components/admin/*`.
- **Technical decisions**: URL-backed filters; optimistic toggles; awaited confirm.
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. `features/category-management/**` built per §11, wired into `app/router.tsx` via `lazy.ts`, legacy `pages/admin/CategoryManagementPage.tsx` and `features/categories/components/admin/*` deleted, and component tests added.
- **Breaking changes**: none beyond B1.
- **Risks**: over-abstracting from one example — keep anything used once inside the feature.
- **Acceptance**: §11.4; component tests for the form container (validation, 409 mapping) and the delete confirm (replacement required).

### Phase 7 — Existing feature migration

- **Objectives**: move every feature onto the foundation following the exemplar.
- **Scope**: §7.4, in this order (each depends on the previous foundation, not on each other unless noted): `account` → `categories` + `discover` → `quizzes` (browse, detail, take, results) → `library` → `quiz-studio` → `leaderboards` → `quiz-sessions` (host, join, participate, report) → `reviews` (if in scope) → `landing`.
- **Dependencies**: Phase 6 and its [Category Management verification gate](frontend-astryx-migration-plan.md#cổng-nghiệm-thu-trước-phase-7).
- **Rules**: the exemplar (§11) plus Appendix A.4 (lists), A.5 (dialogs), A.6 (permissions), A.7 (dates), `RoutedTabs` in A.1.
- **Target files**: `frontend/src/features/**`; delete each migrated `pages/*`, `features/*` old folder and context.
- **Technical decisions**: quiz studio on RHF + zod with field-level errors and the existing autosave/publish logic; quiz sessions on the shared realtime client, `participantId` keys, REST fallback via `GET {id}/results`, `play-layout` mobile-first; a realtime pattern card written from the quiz-sessions migration.
- **Status (2026-12-11, complete)**: all Phase 7 features (`account`, `categories`, `discover`, `leaderboards`, `reviews`, `quizzes`, `library`, `quiz-studio`, `quiz-sessions`, `landing`) migrated onto the V2 foundation on `feature/frontend-v2`; `src/pages/` removed.
- **Breaking changes**: B6, B8, B11 (routes preserved).
- **Risks**: Quiz Studio and live sessions are the largest and most stateful screens — migrate them behind the same routes in one PR each, with a manual test script (create → publish → host → guest join → answer → report).
- **Acceptance**: no imports from `src/pages`, `src/components`, `src/api`, `src/services`; every screen is built from `shared/ui` and semantic tokens only and preserves the QuizMate visual baseline; live session works for a signed-in participant and a guest on a phone viewport.

### Phase 8 — Legacy code and dependency cleanup

- **Objectives**: nothing of V1 remains.
- **Scope**: §7.5; remaining old folders; `style.css`; shadcn generator config and unused shadcn/Radix dependencies; `tailwindcss-animate`, `terser`, unused primitives; `AuthContext` adapter.
- **Dependencies**: Phase 7.
- **Target files**: deletions listed; `frontend/package.json`.
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. Decoupled `landing` and `router.tsx` from V1 contexts/components, deleted all V1 folders (`App.tsx`, `api/`, `components/`, `hooks/`, `services/`, `types/`, `utils/`, `lib/utils.ts`, legacy layouts, `features/auth/`, `features/filters/`, legacy `categories/` & `quizzes/` files), and tightened `eslint.config.js` (`no-restricted-imports` + `exhaustive-deps` as errors) and `scripts/check-tailwind.mjs`.
- **Breaking changes**: none new.
- **Risks**: hidden imports — rely on `tsc` and the boundary lint.
- **Acceptance**: `src/` contains only the §6 folders; dependency list matches §8; lint has no baselined boundary violations left.

### Phase 9 — Testing, validation and documentation

- **Objectives**: confidence and handover.
- **Scope**: tests, manual end-to-end script, accessibility pass, copy review, docs.
- **Dependencies**: Phase 8.
- **Target files**: `frontend/src/**/*.test.ts(x)`, `frontend/AGENTS.md` (frontend rules, exemplar, commands), `skills/quizmate-frontend-feature/SKILL.md`, `frontend/README.md`, `AGENTS.md` (Where to start rows), `README.md` (frontend commands), `CHANGELOG.md`, this plan's status.
- **Technical decisions**: Vitest + Testing Library for foundation and exemplar; a manual end-to-end checklist for live sessions (browser automation is a follow-up).
- **Status (2026-12-11)**: implemented on `feature/frontend-v2`. Added `frontend/AGENTS.md`, `skills/quizmate-frontend-feature/SKILL.md`, `frontend/README.md` (with manual E2E checklist), updated root `AGENTS.md`, expanded `join-session.container.test.tsx`, and verified all 15 test suites (37 tests), `build`, `lint`, and `check:tailwind`. Ready for Phase 10 (Astryx design system replacement).
- **Risks**: test scope creep — cover foundation, exemplar and the guest flow only.
- **Acceptance**: §14.

### Phase 10 — Design system replacement with Astryx

- **Objectives**: replace the `shadcn/ui` + `@radix-ui/react-*` primitive layer under `frontend/src/shared/ui` with [Meta's Astryx](https://github.com/meta/astryx) (`@astryx/*` Core + neutral theme + StyleX peer dependency), while preserving QuizMate's composite APIs, semantic tokens, routes, branding and user flows.
- **Scope**: `frontend/src/styles/` (Astryx neutral theme + `defineTheme`/CSS custom properties + Tailwind v4 layer order), `frontend/src/shared/ui/` primitives and composite wrappers, `frontend/package.json` (Astryx Core, theme, StyleX peer dependency, CLI; remove `shadcn/ui` primitives, `components.json`, and unused `@radix-ui/react-*` packages once their last consumers are gone).
- **Dependencies**: Phase 9 (cleanest after V1 code and legacy `components/ui` are removed; may optionally be pulled forward right after Phase 6 before Phase 7 feature rollout). Requires React 19+ (done in Phase 2) and Node.js 22.13+ for the Astryx CLI.
- **Sources**: [Detailed Astryx migration plan](frontend-astryx-migration-plan.md), [Frontend design system and Astryx adoption](../kb/architecture/frontend-design-system.md), [QuizMate Astryx skill](../skills/quizmate-astryx/SKILL.md), [Frontend UI review workflow](../kb/architecture/frontend-ui-review.md).
- **Target files**: `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/styles/{theme.css,tailwind.css}`, `frontend/src/shared/ui/**`, `frontend/src/app/ui-gallery.page.tsx`, `frontend/AGENTS.md`; delete `frontend/components.json` and unused `@radix-ui/react-*` packages at cleanup.
- **Technical decisions**:
  - Pin matching Astryx Core and theme releases alongside the published StyleX peer dependency; use the neutral theme as the starting point for QuizMate's semantic tokens.
  - Verify stylesheet layer order with Tailwind v4 before adopting Astryx's reset and Core CSS; compare legacy/V2 screens for any CSS reset side effects.
  - Look up actual component props via the pinned CLI (`npm --prefix frontend run astryx -- component <Name>`) before replacing any primitive; keep QuizMate's composite APIs (`FormDialog`, `ConfirmDialog`, `DataTable`, `EmptyState`, `LoadError`, `RowActions`, `SearchBox`, `Pagination`, `RoutedTabs`, `TagInput`) stable so feature code stays insulated.
  - Validate the representative flow (`category-management` + `/__ui`) for table, form/confirmation dialogs, loading/empty states, keyboard focus, portal layering, and phone viewports before wider rollout.
  - Record any UI control without a suitable Astryx equivalent (or needing swizzling) and keep its Radix primitive as a temporary fallback until an accessible replacement covers its behaviour.
- **Breaking changes**: internal primitive implementation swaps from Radix/shadcn to Astryx; `components.json` removed; dev/CI Node image updated to 22.13+ for Astryx CLI usage.
- **Risks**: Astryx is in beta and CSS reset/layer ordering may conflict with Tailwind v4 utilities or portal z-index stacking — mitigated by isolating the theme setup in `src/styles/`, validating on `/__ui` and `category-management` first, and applying `unslop-anything` in `review` mode to every migrated screen.
- **Acceptance**: `category-management`, `/__ui`, and all migrated screens render with Astryx primitives and pass `unslop-anything` review (`kb/architecture/frontend-ui-review.md`); `npm run build`, `npm run lint`, `npm run check:tailwind`, and `npm run test` pass; `components.json` and unused `@radix-ui/react-*` dependencies are removed (or documented if temporarily retained).
- **Status (2026-12-11, Phase 10A–10B)**: `@astryxdesign/core@0.7.22`, `@astryxdesign/theme-neutral@0.7.22`, and `@stylexjs/stylex` installed; Astryx CSS layers + `<Theme theme={neutralTheme}>` wired; `components.json` and 10 unused/replaced Radix/`cmdk` packages removed. Migrated `shared/ui` primitives to Astryx: `separator` (`Divider`), `progress` (`ProgressBar`), `skeleton` (`Skeleton`), `badge` (`Badge`), `alert` (`Banner`), `avatar` (`Avatar`), `checkbox` (`CheckboxInput`), `button` (`Button`), `input` (`TextInput` for controlled text types), `textarea` (`TextArea`), `card` (`Card`), `switch` (`Switch`), `tooltip` (`Tooltip`), and native `<label>` (`label`/`form`). Temporary Radix fallbacks retained for compound overlays (`dialog`, `alert-dialog`, `popover`, `dropdown-menu`, `select`, `sheet`, and `Slot` for `asChild`) pending compound/jsdom adapter migration in Phase 10C.

### Phase 11 — Quality gates and verification

- **Status (2026-12-11, implemented on `feature/frontend-v2-phase-11`)**: `.github/workflows/frontend-checks.yml` added (making it required on `main` is a repository setting); KB scanner remapped to V2 and curated pages rewritten; publish checklist, shared validator and 120 s polling in Quiz Studio; silent catches removed; `frontend/VERIFICATION.md` added; the landing exclusion in `check-tailwind.mjs` became a shrink-only baseline. The `VERIFICATION.md` rows have not been run yet.
- **Objectives**: keep the V2 rules from eroding once the migration ends, and make behaviour checks repeatable.
- **Scope**: CI, lint baselines, the frontend knowledge base, Quiz Studio publish, error handling, a verification table.
- **Dependencies**: Phase 9; independent of Phase 10 except where both touch `quiz-studio.container.tsx`.
- **Target files**: `.github/workflows/` (frontend check job), `frontend/package.json` (`check` script), `tools/kb_frontend.py` and `kb/frontend/**`, `frontend/src/features/quiz-studio/**`, `frontend/src/features/leaderboards/hooks/leaderboards.queries.ts`, `frontend/src/features/quiz-sessions/containers/participate-session.container.tsx`, `frontend/VERIFICATION.md`, `frontend/AGENTS.md`.
- **Technical decisions**:
  - **Gates in CI.** A frontend job runs `npm ci`, `npm run lint`, `npm run test`, `npm run check:tailwind` and `npm run build` on pull requests that touch `frontend/`, and `python3 tools/kb.py generate` (no diff) plus `python3 tools/kb.py check` on pull requests that touch `frontend/`, `kb/`, `tools/kb*.py` or backend sources. Any future lint exception lives in a committed baseline that may only shrink: CI fails when it grows.
  - **Knowledge base current with the code.** After merging `docs/frontend-v2-plan`, map `AREA_PREFIXES` in `tools/kb_frontend.py` to the V2 feature folders, point the scanner at `httpClient` and `realtimeClient`, rewrite `kb/frontend` area pages and pattern exemplars against V2 files, and record legacy, duplicate and dead code in `kb/frontend/overlay.json`.
  - **Publish checklist.** Move Quiz Studio's client checks into one pure `validateForPublish(values)` in `features/quiz-studio/utils/`; render its result and the backend's `errors[]` in one checklist grouped by question, where each item scrolls to the question and focuses the named field; Publish runs the client check first and sends nothing while the list is non-empty; restore polling of the publish tracking every 3 s until a final status or 120 s.
  - **No silent failures** (A.8 rule 6): replace the bare `.catch(() => {})` calls; a failed re-subscribe shows the leaderboard as not live.
  - **Verification table.** `frontend/VERIFICATION.md` lists, per flow (sign-in, browse, take and results, studio draft/AI/publish, library, host, join as user and as guest, participate, session report, admin categories), the criterion, the role, the expected text and the last check date; it absorbs the manual E2E checklist from `frontend/README.md`.
- **Breaking changes**: none for users; pull requests now fail on lint, test, Tailwind or KB check errors.
- **Risks**: CI time on every frontend pull request (cache `~/.npm`); Node version for the Astryx CLI (Phase 10) must match the CI image.
- **Acceptance**: the CI job is required on `main`; `python3 tools/kb.py check` passes with V2 area keys; a publish with backend errors shows one grouped checklist and each item focuses its question; `grep -rn "catch(() => {})" frontend/src` returns nothing; `VERIFICATION.md` has a row per flow and role and replaces the README checklist.

### 13.1 Status audit (2026-12-11)

Checked against the code on `feature/frontend-v2` (commit `27c524d` plus the uncommitted Phase 10 work in its worktree). Build, lint and tests were not re-run for this audit.

| Item | Finding | Action |
|---|---|---|
| Phases 1–9 | Folder structure matches §6; V1 folders gone; 11 feature folders; one `RealtimeClient` (`shared/api/realtime/realtime-client.ts`); 15 test files; no `eslint-disable` in `src`; no Vietnamese strings left (D2) | Done |
| D3 | `features/reviews` exists; Library has a results tab (`library/views/my-results-tab.view.tsx`) | Done; admin quiz list stays deferred |
| Publish flow (§2 "Keep") | `quiz-studio.container.tsx` listens for 300/301 but polls the tracking **once** after 3 s; if the publish is still running and the push is missed, the button stays busy. The V1 publisher polled until a 120 s timeout | Restore the polling loop with a timeout (Phase 11) |
| Publish errors | Backend `errors[]` render as an alert list; items do not lead to the question, and client checks are separate from it | Phase 11, §12 rule 18 |
| Silent failures | `.catch(() => {})` in `features/leaderboards/hooks/leaderboards.queries.ts` (subscribe and re-subscribe) and on re-join in `quiz-sessions/containers/participate-session.container.tsx` | Phase 11, A.8 rule 6 |
| DoD 1 | `scripts/check-tailwind.mjs` excludes `src/features/landing/components`, which still uses raw palette classes | Phase 11: replaced by a shrink-only baseline (35 violations in 7 landing files) |
| DoD 9 | CI (`.github/workflows/azure-static-web-apps-*.yml`) runs only `npm run build`; lint, tests and `check:tailwind` run locally only | Phase 11 |
| Frontend KB | `kb/frontend/` (generated facts, area pages, patterns) exists only on `docs/frontend-v2-plan` and describes V1 | Phase 11: merge, then remap areas to V2 feature folders and regenerate |

### 13.2 Integration with backend V2 (2026-12-11)

`feature/frontend-v2` (Phases 1–11) and `v2` (backend V2, see [V2 architecture plan](v2-architecture-plan.md)) were merged into `docs/backend-refactor-plan`. Conflicts were resolved this way: the V1 frontend files that `v2` still edited stay deleted, and `v2`'s V1 frontend changes (live answer input, guest-aware join hook, nullable live question images) were **not** ported. The plan and ADR 0006 keep the frontend branch version.

`python3 tools/kb.py fe-api` on the combined branch: 67 HTTP call sites, **53 matched, 14 unmatched**; 94 backend operations have no frontend caller.

| Drift | Where in the frontend | Backend V2 |
|---|---|---|
| `api/categories*` and `quizzes/by-category-slug/*` removed (14 call sites) | `features/categories`, `features/category-management`, discover sections built on categories | Curriculum → grade → subject → topic (`api/curriculums`, `api/grades`, `api/subjects`, `api/topics`) |
| Quiz draft takes `subjectId` and `primaryTopicId`, not `categoryId` | `quiz-studio/models/request/quiz-draft.request.ts`, studio form and schema, AI draft dialog | `SaveQuizDraftRequest` |
| New question types `FillInTheBlank`, `Matching`, `Ordering`; points may be fractional | Studio editor (three types only), take quiz, live participate, results | `QuestionType`, `SubmitQuizSessionAnswerRequest` (`selectedAnswerIds`, `textAnswer`, `matchingPairs`, `orderedAnswerIds`) |
| Publish dry run `GET api/quizzes/{id}/publish-validation` | `validateForPublish` mirrors V1 rules only | Unified publish validator |
| New areas with no screens | — | classrooms, assignments, analytics, question-bank, family accounts |

### Phase 12 — Port to the backend V2 contracts

- **Objectives**: make every frontend call match a backend V2 operation (`fe-api` reports 0 unmatched) and support the V2 question types.
- **Scope**: replace `categories` and `category-management` with a `curriculum` browse feature and an admin `curriculum-management` feature (subjects, topics); switch Quiz Studio to subject/topic and the six question types; extend take, participate and results views for the new answer shapes and fractional points; call `publish-validation` before publishing and keep `validateForPublish` for instant feedback. Screens for classrooms, assignments, analytics and the question bank are separate features planned in the [V2 architecture plan](v2-architecture-plan.md).
- **Acceptance**: `python3 tools/kb.py fe-api` shows no unmatched call; `kb/frontend/overlay.json` marks removed category code dead; `VERIFICATION.md` rows B3, D1–D7, F5 and G1–G3 are rewritten for curriculum and pass.
- **Status (2026-12-11, implemented on `feat/frontend-v2-phase-12`)**: `features/curriculum` (subjects overview and detail, `SubjectPickerContainer`) and `features/curriculum-management` (subjects and topics; the reference feature, moved from `category-management`) replace the category features; discover shows subjects. Quiz Studio saves subject, primary topic, stage, per-question topic, cognitive level, audio URL and grading options, edits all six question types (`question-editor.container.tsx`), mirrors the per-type backend rules in `validateForPublish` and calls `publish-validation` before publishing. Take, participate and results share `AnswerInputView` and `answer-input.utility.ts` for the new answer shapes; scores render through `formatPoints`. Quiz slugs were removed by the backend (`GET quizzes/by-slug/{slug}` returns 410), so quiz routes use `:quizId`. `fe-api`: 72 call sites, 0 unmatched; `npm run check` and `kb.py check` pass. The rewritten `VERIFICATION.md` rows have not been run against a live backend yet.

---

## 14. Definition of Done

The migration is done when all of these hold:

1. **QuizMate identity and Astryx adoption**: screens use the shared Astryx foundation and preserve the intended branding and user flows, verified with before/after screenshots and interaction review; no hex or raw palette class outside `frontend/src/styles` and `frontend/src/shared/ui` (`check-tailwind.mjs` passes and `scripts/check-tailwind.baseline.json` is empty; until then it lists the landing sections and may only shrink).
2. **Shared UI as code**: every composite in §7.2 exists in `frontend/src/shared/ui`, is shown on `/__ui`, and is used by at least one feature (or removed); no feature keeps its own copy of a shared component.
3. **One way to do each thing**: one HTTP client, one realtime connection, one notification API, one confirm dialog, one empty/loading/error set, one form approach, one session source. No React context wraps server data.
4. **Contracts**: every call matches V2 (`kb/api/catalog.json`); §3.1 fixed; endpoints only in `config/api-endpoints.ts`; types match `kb/api/dtos.json`.
5. **Structure**: `frontend/src` contains only the §6 folders; layer boundaries enforced by lint with no suppressions.
6. **Exemplar**: `features/curriculum-management` meets §11.4 and is referenced from `frontend/AGENTS.md` and the frontend feature skill.
7. **Business behaviour preserved**: auth, browse, take, results, library, studio (draft, AI draft, publish), leaderboard, host/join/participate (including guests), session report and admin curriculum work end to end; public routes in B11 unchanged.
8. **Dependencies** match §8; no unused packages.
9. **Quality**: `npm run build`, `npm run lint`, `npm run test` and `npm run check:tailwind` pass **in CI** on every frontend pull request; `python3 tools/kb.py check` passes; every row of `frontend/VERIFICATION.md` passes on desktop and phone viewports.
10. **Docs**: `frontend/AGENTS.md`, the feature skill, `frontend/README.md`, root `AGENTS.md` and `CHANGELOG.md` updated; this plan marked implemented; no reference repository name, private path, value or source in this repository.

---

## 15. Open decisions

| # | Decision | Recommendation |
|---|---|---|
| D1 | What may be taken from the reference | **Decided 2026-12-10: rules only.** No tokens, generator, class maps, icons or source are copied; QuizMate writes its own values |
| D2 | UI language (today mostly English, 15 files Vietnamese) | **Decided 2026-12-11:** English (`en`) for V2, with all strings centralized in `ui-messages.const.ts` / `messages.const.ts` so Vietnamese and other languages can be added later |
| D3 | V2 product scope for unused capabilities: reviews, result history, admin quiz list | Include reviews and result history (contracts exist, small screens); defer admin quiz list |
| D4 | Ask the backend to emit UTC timestamps with offset | Yes, as a separate backend task; the frontend parses offset-less values as UTC meanwhile |
| D5 | Icon set | **Settled by D1:** `lucide-react`, re-exported from `shared/icons` |
| D6 | Integration branch | **Decided 2026-12-10:** `feature/frontend-v2`, cut from `docs/frontend-v2-plan` (based on `docs/backend-refactor-plan`) |
| D7 | Adopt the reference's visual language? | **Decided 2026-12-10: no.** Keep QuizMate's current look; learn the reference's organisation only |
| D8 | Replace `shadcn/ui` with [Meta Astryx](https://github.com/meta/astryx)? | **Decided 2026-12-11: yes, in Phase 10.** Adopt Astryx Core + neutral theme under `shared/ui` following `kb/architecture/frontend-design-system.md`, `skills/quizmate-astryx/SKILL.md`, and [frontend-astryx-migration-plan.md](frontend-astryx-migration-plan.md), keeping QuizMate's composite APIs, branding, routes, and user flows |

---

## Appendix A. Implementation specification

Everything an implementer needs from the reference frontend is restated here as QuizMate rules. **Nothing in Phases 2–9 requires access to the reference repository**; `$REF` paths elsewhere in this document record where a rule came from and can be ignored when implementing. Visible text in the examples is placeholder English until D2 picks the UI language.

### A.1 Composite components (`frontend/src/shared/ui`)

Composites are built on Astryx where it covers the required behaviour. They keep QuizMate's visual identity, accept `className`, forward refs where they wrap a focusable element, and get their visible text from props (callers pass strings from their `messages.const.ts`; composites own no product copy except the generic defaults in `shared/ui/ui-messages.const.ts`).

#### `FormField` (`shared/forms/form-field.tsx`)

| Prop | Type | Notes |
|---|---|---|
| `control`, `name` | RHF | Field binding |
| `label` | `string` | Rendered as `<label>`; also the accessible name |
| `required` | `boolean` | Shows the required marker after the label |
| `description` | `string?` | Helper text under the control |
| `children` | `(field) => ReactNode` | The primitive (`Input`, `Textarea`, `Select`, `Checkbox`…) |

Behaviour: the error message renders under the control in the destructive text style, replaces `description` while present, and is linked with `aria-describedby`; `aria-invalid` is set on the control. Errors show after the field is touched or after a submit attempt, never while the user is still typing for the first time.

#### `FormDialog` (`shared/ui/form-dialog/`)

| Prop | Type | Default |
|---|---|---|
| `open`, `onOpenChange` | `boolean`, `(open) => void` | — |
| `title` | `string` | — |
| `description` | `string?` | — |
| `submitText`, `cancelText` | `string` | generic Save / Cancel |
| `onSubmit` | `() => void \| Promise<void>` | — |
| `isSubmitting` | `boolean` | `false` |
| `submitDisabled` | `boolean` | `false` |
| `isDirty` | `boolean` | `false` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` |
| `children` | form body | — |

Behaviour: the body is a `<form>`; Enter in a single-line input submits; the submit button shows a spinner and is disabled while `isSubmitting`; while submitting, Escape, outside click and the close button do nothing; closing with `isDirty` asks "Discard changes?" (a `ConfirmDialog`) first; focus goes to the first field on open and returns to the trigger on close. The dialog **does not close itself** after submit: the container closes it on success.

#### `ConfirmDialog` (`shared/ui/confirm-dialog/`)

| Prop | Type | Default |
|---|---|---|
| `open`, `onOpenChange` | | — |
| `title`, `message` | `string` | — |
| `confirmText`, `cancelText` | `string` | generic Confirm / Cancel |
| `tone` | `'default' \| 'danger'` | `'default'` |
| `onConfirm` | `(input: { replacementId?: number }) => void \| Promise<void>` | — |
| `typedConfirmation` | `{ label, placeholder, expected }?` | — |
| `replacement` | `{ label, placeholder, options: { id, label }[], required: boolean }?` | — |
| `hideCancel` | `boolean` | `false` (single-button blocking notice) |

Behaviour: `danger` uses the destructive button variant and a warning icon. Confirm is disabled until the typed text equals `expected` (trimmed, case-sensitive) and, when `replacement.required`, an option is chosen. If `onConfirm` returns a promise, the dialog stays open, the confirm button shows a spinner, both buttons are disabled, and the dialog closes only when the promise resolves; on rejection it stays open (the error is notified by the caller or the global handler). Initial focus is on Cancel for `danger`, on Confirm otherwise. Destructive messages end with a sentence saying the action cannot be undone.

#### `EmptyState` (`shared/ui/empty-state/`)

| Prop | Type |
|---|---|
| `variant` | `'none-yet' \| 'no-results'` |
| `title`, `description` | `string` |
| `action` | `{ label, onClick }?` (shown only for `none-yet`) |
| `onClearFilters` | `() => void?` (shown only for `no-results`) |
| `size` | `'sm' \| 'md'` |

Rule: a list that can be searched or filtered must render `no-results` when the result is empty **and** a search or filter is active (`isNarrowing`), and `none-yet` otherwise.

#### `LoadError` (`shared/ui/load-error/`) and `PageLoader` (`shared/ui/page-loader/`)

`LoadError` props: `mode: 'page' | 'inline' | 'toast' | 'silent'`, `title?`, `message?`, `onRetry?`. `page` fills the content area with message and Retry; `inline` renders a compact alert inside a section; `toast` notifies once and renders nothing; `silent` renders nothing (logs only). It is also the fallback of the route-level error boundary (`mode="page"`) and of every `Suspense` boundary around a lazy dialog (`mode="toast"`). `PageLoader` is the full-content loader used by route `Suspense` and session-guard loading, built from the current loader component.

#### `DataTable<T>` (`shared/ui/data-table/`)

| Prop | Type | Notes |
|---|---|---|
| `columns` | `ColumnConfig<T>[]` | `{ key, header, width?, align?: 'start'\|'center'\|'end', cell?: (row) => ReactNode }`; declared in the feature's `configurations/<name>-columns.const.ts` |
| `rows` | `T[]` | — |
| `getRowId` | `(row) => number \| string` | — |
| `isLoading` | `boolean` | Renders `skeletonRows` skeleton rows (default 8), keeps headers |
| `empty` | `ReactNode` | Usually an `EmptyState` |
| `onRowClick` | `(row) => void?` | Row becomes keyboard-activatable |
| `busyRowIds` | `Set<id>?` | Rows with a pending mutation: dimmed, actions disabled |

Sorting and filtering are done by the server or in the feature's hooks, never inside the table.

#### `Pagination` (`shared/ui/pagination/`)

Props `page`, `pageSize`, `totalCount`, `onPageChange`, `pageSizeOptions?` (default `[10, 20, 50]`, max 100 per backend). Hidden when `totalCount <= pageSize` and page is 1. Reads and writes nothing itself; the container syncs it to URL search params.

#### `RowActions` (`shared/ui/row-actions/`)

Props `items: { key, label, icon?, tone?: 'default'|'danger', disabled?, onSelect }[]`, `ariaLabel` (required, e.g. "Actions for <name>"), `disabled?`. A `DropdownMenu` behind an icon button; danger items last, separated. Disabled while the row is busy.

#### `SearchBox` (`shared/ui/search-box/`)

Props `value`, `onChange` (debounced, 350 ms), `placeholder`, `ariaLabel`, `width?`. Clear button when non-empty; Escape clears; the input shows the typed value immediately, only `onChange` is debounced. Containers store the value in the URL (`?search=`).

#### `RoutedTabs` (`shared/ui/routed-tabs/`)

Props `tabs: { label, to, count? }[]`. Renders the current tab style; the active tab is derived from the route; each tab is a link (middle-click and back button work). Child routes render in an `<Outlet />`; data shared by all tabs is fetched in the parent route's container.

#### `TagInput` (`shared/ui/tag-input/`)

Props `value: string[]`, `onChange`, `placeholder`, `maxTags?`, `maxLength?`, `invalid?`. Enter or comma adds a trimmed, de-duplicated (case-insensitive) tag; Backspace on empty input removes the last; each tag has a remove button with an accessible name.

#### `notify` (`shared/notify/notify.ts`)

`notify.success(text)`, `notify.error(text | ApiError)`, `notify.info(text)`, `notify.warning(text)`. Keeps today's toast position, duration and colours (D7). Identical messages within the visible window are shown once (toast id = message). `notify.error(ApiError)` uses the message rules in A.3. No other module imports `react-hot-toast`.

### A.2 Copy and messages

1. Every visible string of a feature lives in `features/<f>/configurations/messages.const.ts`. No string literals in containers or views (review rule; lint cannot detect all cases).
2. Shape: one exported object per surface, `SCREAMING_SNAKE` names ending in `_MESSAGES`, camelCase keys, values are strings or functions for interpolation:

   ```ts
   export const CATEGORY_LIST_MESSAGES = {
   	title: 'Categories',
   	createButton: 'Create category',
   	deleteSucceeded: (name: string) => `Deleted category ${name}`,
   } as const;
   ```
3. Never invent product copy. A screen with no agreed text uses the existing V1 text; a new string is agreed in the PR description.
4. Success toasts: "<Action past tense> <object>" (for example "Deleted category Science"). Errors follow A.3.
5. Inline validation text comes from the zod schema, whose messages come from the same const file; generic ones (required, too long, invalid email) come from `shared/forms/zod-messages.ts`.
6. Accessible names are the test locators: every interactive element has a visible label or `aria-label` (icon buttons always); `data-testid` only where no accessible name is possible (table cells, rows).
7. Glossary terms (`glossary.md`) are used in copy as in code.

### A.3 API errors to messages

`httpClient` converts every failure to `ApiError`. Message choice, in order: field errors go to fields; then the table below.

| Case | Detection | User sees | Where |
|---|---|---|---|
| Validation | 400 with `errors` dictionary | Field messages; if a key has no field, its message in a toast | Form fields |
| Business rule | 400 without `errors` | ProblemDetails `detail` if present, else feature fallback | Toast, or form-level alert in dialogs |
| Unauthenticated | 401 | Nothing (session cleared, redirect to `/login?returnUrl=`) | — |
| Forbidden | 403 | "You don't have permission to do this." | Toast; route load → Forbidden page |
| Not found | 404 | Route load → Not Found page; action → "This item no longer exists." + refetch list | Page / toast |
| Conflict | 409 with `code` `DuplicateEmail`/`DuplicateUserName` | Field message on email / user name | Form field |
| Conflict | 409 on a name field (duplicate) | Field message on the name field ("<Object> already exists") | Form field |
| Conflict | 409 stale `expectedDraftVersion` | "This draft changed elsewhere. Reload to continue." with Reload action | Studio banner |
| Conflict | other 409 | `detail` if present, else feature fallback | Toast |
| Publish errors | 400 with `errors: [{questionIndex, field, message}]` | Each error next to its question/field, plus a summary count | Studio |
| Rate limited | 429 | "Too many attempts. Try again in N seconds." (N from `Retry-After`) | Toast / form alert |
| Server error | 5xx | Generic "Something went wrong. Please try again." (no detail) | Toast |
| Network / timeout | no response | "Can't reach QuizMate. Check your connection." | Toast |
| Cancelled | aborted request | Nothing | — |

Rules: never branch on `detail` text; never check uniqueness on the client — submit and map the 409; the backend's refusal is always shown, even when the UI already hid the action.

### A.4 Management list page

Applies to every page that lists records with search, filter and row actions (admin categories first; library lists, hosted sessions, result history follow it).

1. Layout: page title and primary action ("Create …") on one row; toolbar below with `SearchBox` and filter popover; then `DataTable` (or a card grid where the current look uses cards) and `Pagination`.
2. State in the URL: `search`, filters, `page`, `pageSize` are search params; the query key includes them; back/forward restores the list.
3. `isNarrowing = search !== '' || any filter set`. Empty + narrowing → `EmptyState variant="no-results"` with "Clear filters"; empty otherwise → `variant="none-yet"` with the create action.
4. Loading: skeleton rows on first load; on page/filter change keep the previous rows visible (`placeholderData: keepPreviousData`) with a subtle busy indicator.
5. Error on the list request: `LoadError mode="inline"` with Retry in place of the table.
6. Row actions through `RowActions`; destructive ones through `ConfirmDialog`; the row is busy (`busyRowIds`) while its mutation runs and its menu cannot open.
7. Toggles (active, featured, visibility) update optimistically and roll back with an error toast on failure.
8. After create/update/delete: success toast, invalidate the list key, close the dialog.
9. Filter popover: a `Popover` with the filter controls and Apply / Reset; the trigger shows the count of active filters.

### A.5 Dialogs

1. The container owns dialog state in its reducer (`{ kind: 'create' } | { kind: 'edit', id } | { kind: 'delete', id } | null`) and renders the dialog only while open (`state && <… />`), so form state resets on every open.
2. Form dialogs use `FormDialog`; confirmations use `ConfirmDialog`; no feature builds its own dialog shell.
3. Dialog views are presentational: values and callbacks in, no data fetching; the container's mutation hook runs the request.
4. Dialogs opened by user action and heavy enough to matter are lazy (`React.lazy`) inside a `Suspense` whose fallback is nothing and whose error boundary is `LoadError mode="toast"`.
5. On phone viewports (`play-layout` and below `md`) dialogs are full screen.

### A.6 Permissions

1. Roles come from `UserResponse.role` (`User` | `Admin`), compared through `hasRole(user, 'Admin')` in `shared/auth/permissions.ts`; never lowercase-compare strings inline.
2. Route level: `RequireRole role="Admin"` around admin routes → Forbidden page.
3. Record level: derive from response data (`quiz.owner.id === currentUser.id`, session `hostId`), in a small helper in the feature (`canEditQuiz(quiz, user)`), never a client-side role matrix.
4. Hide actions the user can never perform; disable (with a tooltip) actions blocked by state (for example "Publish" while there are no unpublished changes).
5. Guests (guest token) reach only the join/participate screens; the participate route works with either token.
6. The frontend gate is cosmetic: the backend's 403/404 is always surfaced (A.3).

### A.7 Dates and times

1. Parse with `parseServerDate` (`lib/server-date.ts`): ISO strings with an offset are parsed as-is; without an offset they are treated as UTC (D4).
2. Format with `formatDate`, `formatDateTime`, `formatTime`, `formatRelative` in `lib/format.ts`, built on `Intl.DateTimeFormat` / `Intl.RelativeTimeFormat` with the app locale chosen in D2; no other code calls `toLocale*String` or `new Intl.*`.
3. Default formats: date `dd/MM/yyyy`, date-time `dd/MM/yyyy HH:mm`, time `HH:mm`; durations (time taken) as `m:ss` via `formatDuration(seconds)`.
4. Display in the browser's time zone; send to the backend as ISO strings in UTC.

### A.8 State and data

1. Server data only in TanStack Query. One key factory per feature:

   ```ts
   export const categoryManagementKeys = {
   	all: ['category-management'] as const,
   	list: (filter: CategoryListFilter) => [...categoryManagementKeys.all, 'list', filter] as const,
   };
   ```
   Invalidate with the narrowest key that covers the change; a mutation that affects another feature invalidates that feature's `all` key through its exported key factory.
2. Query client defaults: `staleTime` 30 s, `retry` 1 for queries and 0 for mutations, `refetchOnWindowFocus` false; global `onError` for queries and mutations that have no `onError` of their own calls `notify.error` once.
3. UI state in a feature reducer created by `createInitialState()` (a factory, never a shared object); state values are never mutated — copy, then change.
4. Realtime pushes are written into the Query cache with `setQueryData`; views never subscribe to the hub directly.
5. React context only for UI state shared across a deep tree (live session screen); never to hold server data.
6. A failure is never swallowed: requests outside Query (realtime re-subscribe, unsubscribe on unmount, best-effort polling) rethrow, call `notify.error`, or log with a one-line comment explaining why ignoring is safe (for example, unsubscribe during unmount). A load whose view must tell empty from failed exposes the Query error state, not an empty list.

### A.9 Lint, format and boundaries

`frontend/.prettierrc`:

```json
{ "useTabs": true, "tabWidth": 4, "singleQuote": true, "printWidth": 100, "trailingComma": "all" }
```

`frontend/eslint.config.js` enforces the boundaries with core `no-restricted-imports`, one config block per folder (cross-layer imports always use the `@/` alias; relative imports stay inside one feature or module):

| Folder | May not import |
|---|---|
| `src/config` | anything under `@/` |
| `src/lib` | `@/shared`, `@/features`, `@/layouts`, `@/app` |
| `src/shared` | `@/features`, `@/layouts`, `@/app` |
| `src/shared/ui` | additionally `@/shared/api`, `@/shared/auth` |
| `src/features/<a>` | `@/features/<b>/**` (only `@/features/<b>`, its `index.ts`); `@/layouts`, `@/app` — warnings until Phase 8 |
| `src/layouts` | `@/app` (rule added when layouts move to V2 in Phase 4) |
| every V2 folder | the V1 folders `@/api`, `@/components`, `@/pages`, `@/services`, `@/types`, `@/utils`, `@/hooks` |

Plus: in V2 folders, `axios` only inside `shared/api`, `react-hot-toast` only inside `shared/notify`, `@microsoft/signalr` only inside `shared/api/realtime`; `react-hooks/exhaustive-deps` as an error; `eslint-plugin-react` removed. `scripts/check-tailwind.mjs` fails on hex colours and raw palette classes (`(bg|text|border|ring|from|to|via)-(slate|gray|zinc|neutral|cyan|sky|blue|red|green|emerald|amber|yellow|indigo|violet|purple|pink|rose|orange|teal|lime|stone)-\d+`) in `src/features` and `src/layouts`.

### A.10 Lazy loading and error boundaries

1. Each feature's `lazy.ts` exports its route elements with `React.lazy`; `app/router.tsx` imports only from `lazy.ts`; other features import only `index.ts`.
2. Every lazy route sits under one `Suspense` (`PageLoader`) and one error boundary (`LoadError mode="page"`) per layout.
3. A chunk-load failure (deployment changed file hashes) triggers one full reload, guarded by a `sessionStorage` flag so it never loops.
