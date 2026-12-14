# Frontend digest

The one frontend page to read whole. Retrieve everything else through the CLI: `python3 tools/kb.py fe-area <key>`, `fe-routes [prefix]`, `fe-api [text] [--uncalled]`, `fe-show <Component|hook>`, `fe-search <words>`, and `exemplar <pattern>`. Rules and file formats: [kb/README.md](../README.md). Backend orientation: [backend digest](../digest.md). Layer rules: the frontend rules (local agent file); feature checklist: `quizmate-frontend-feature` skill (local agent file).

This knowledge base describes the frontend **as built** on this branch (the Frontend V2 layout). Where code is still due to change, pages name the target and say so.

## 1. What this is

`frontend/` is a single-page React + TypeScript app built by Vite, styled with Tailwind 4 and semantic tokens, with shared UI on Astryx (`@astryxdesign/core`) plus a few Radix fallbacks. It talks to the backend through one axios instance (`httpClient`) and one SignalR connection (`realtimeClient`). Checks: `npm run lint` (ESLint with layer boundaries), `npm run test` (Vitest), `npm run check:tailwind`, `npm run build`. Per `AGENTS.md`, run them only when asked.

| Concern | Library | Where |
|---|---|---|
| Providers | Astryx `Theme`, TanStack Query, React Router data router | `frontend/src/app/app.tsx` |
| Routing | `createBrowserRouter`, lazy feature routes, guard layout routes | `frontend/src/app/router.tsx` |
| Server state | TanStack Query 5 (`staleTime` 30 s, `retry` 1/0, global `onError`) | `frontend/src/app/query-client.ts` |
| HTTP | axios, base `VITE_API_URL + /api`, 15 s timeout, `ApiError` | `frontend/src/shared/api/http-client.ts` |
| Endpoints | One dictionary per backend area | `frontend/src/config/api-endpoints.ts` |
| Realtime | `@microsoft/signalr`, `/hubs/websocket` | `frontend/src/shared/api/realtime/realtime-client.ts` |
| Session | Token storage, `useSession`, guards, `hasRole` | `frontend/src/shared/auth/` |
| Feedback | `notify` over react-hot-toast, one `AppToaster` | `frontend/src/shared/notify/notify.ts` |
| Forms | react-hook-form + zod, `FormField`, `applyApiFormErrors` | `frontend/src/shared/forms/` |
| UI kit | Primitives and composites | `frontend/src/shared/ui/` |
| Tokens | Semantic CSS variables | `frontend/src/styles/theme.css` |

## 2. Folder map and layers

```text
src/
  config/     env.ts  api-endpoints.ts  app-routes.ts
  lib/        cn  entity-id  format  query-string  server-date
  shared/     api/ (+ realtime/)  auth/  forms/  hooks/  icons/  notify/  types/  ui/
  features/   <feature>/ api/ models/{request,response,view}/ configurations/ hooks/
              containers/ views/ [mappers/ utils/] index.ts lazy.ts
  layouts/    app-layout/ auth-layout/ play-layout/ public-layout/ pages/
  app/        app.tsx  router.tsx  query-client.ts  app-error-boundary.tsx  ui-gallery.page.tsx
  styles/     theme.css  tailwind.css
  test/       setup.ts
```

Dependencies flow `config → lib → shared → shared/ui → features → layouts → app`, enforced by `no-restricted-imports` in `frontend/eslint.config.js`. Features import each other only through `@/features/<f>` (`index.ts`); the router imports only `@/features/<f>/lazy`. Only `shared/api` may import `axios` and `@microsoft/signalr`; only `shared/notify` may import `react-hot-toast`.

## 3. How a feature is laid out

Copy `frontend/src/features/curriculum-management/` (the reference feature, plan §11):

- `api/<f>.api.ts`: async functions over `httpClient`, URLs from `api-endpoints.ts`, returning response models.
- `models/`: request and response types matching `kb/api/dtos.json`; `view/` for URL filters and view state.
- `configurations/`: `messages.const.ts` (all visible English copy), zod schemas, table columns.
- `hooks/`: `<f>.keys.ts` (key factory from `all`), `<f>.queries.ts` (one hook per query or mutation), reducers with `createInitialState()`.
- `containers/`: call hooks, own dialogs, navigate, notify. `views/`: props in, callbacks out; never import `api/` or `hooks/`.
- `index.ts`: what other features may use. `lazy.ts`: route pages.

## 4. Areas

`tools/kb_frontend.py` maps paths to areas (`AREA_PREFIXES`: one per feature folder, plus `app-shell` and `shared`); `fe-area <key>` prints metrics, routes and backend operations.

| Key | Scope | Backend areas |
|---|---|---|
| [`app-shell`](areas/app-shell.md) | Providers, router, layouts, error pages | — |
| [`shared`](areas/shared.md) | config, lib, http and realtime clients, auth, notify, forms, UI kit | `websockets`, `account` |
| [`account`](areas/account.md) | Login, register, settings | `account` |
| [`landing`](areas/landing.md) | Public marketing page at `/` | — |
| [`discover`](areas/discover.md) | Signed-in home (`/home`) | `curriculum`, `quizzes` |
| [`curriculum`](areas/curriculum.md) | Subject browse and detail; the subject picker | `curriculum`, `quizzes` |
| [`question-bank`](areas/question-bank.md) | Bank editor, Studio import and matrix generation | `question-bank`, `quizzes` |
| [`family`](areas/family.md) | Parent links, managed child accounts and weekly reports | `account`, `analytics` |
| [`analytics`](areas/analytics.md) | Skill map, mistakes, smart practice and classroom heatmap | `analytics`, `classrooms` |
| [`assignments`](areas/assignments.md) | Assignment management, pinned attempts and gradebook | `assignments`, `results` |
| [`classrooms`](areas/classrooms.md) | Teaching and enrolled classrooms, rosters, groups and live hosting | `classrooms`, `quiz-sessions` |
| [`curriculum-management`](areas/curriculum-management.md) | Admin subjects and topics; the reference feature | `curriculum` |
| [`quizzes`](areas/quizzes.md) | Quiz browse, detail, take, results and admin lists | `quizzes`, `results` |
| [`leaderboards`](areas/leaderboards.md) | Live quiz leaderboard inside quiz detail | `leaderboards`, `websockets` |
| [`reviews`](areas/reviews.md) | Quiz reviews and individual review links | `quizzes` |
| [`library`](areas/library.md) | Own quizzes, saved quizzes, results, hosted sessions | `quizzes`, `results`, `quiz-sessions` |
| [`quiz-studio`](areas/quiz-studio.md) | Drafts, AI draft, publish | `quizzes`, `websockets` |
| [`quiz-sessions`](areas/quiz-sessions.md) | Host, join (users and guests), participate, report | `quiz-sessions`, `websockets` |
| [`arcade`](areas/arcade.md) | Topic practice with four games, behind `VITE_ARCADE_PRACTICE` | `arcade` |

## 5. Routes and auth

`fe-routes` prints the composed table. Shape: `/` under `PublicLayout`; `/join/:joinCode` and `/quizzes/participate/:sessionId` under `PlayLayout` with no guard (guests play); `/login`, `/register` under `RequireGuest` > `AuthLayout`; every other page under `RequireAuth` > `AppLayout`; `/admin/curriculum` also under `RequireRole role="Admin"`; `/forbidden`, `/404` and `*` at the root; `/__ui` (shared UI gallery) in dev builds only.

The token lives in `localStorage` (`frontend/src/shared/auth/token-storage.ts`); `httpClient` adds it unless the call sets `authMode: 'guest'` (per-session guest token from `guest-token-storage.ts`) or `'none'`. A 401 clears the session and redirects to `/login?returnUrl=`.

## 6. Data and the backend

- **Every call site is joined to a backend operation**: `fe-api <text>` lists them; `python3 tools/kb.py show <operationId>` prints the frontend callers under the backend contract; `fe-api --uncalled` lists operations no screen uses (admin quiz list, single-item reads, legacy create/update). Before changing a contract, run `show <operationId>` and update every caller.
- **Server data only in TanStack Query**, keys only from factories, invalidation through the narrowest key; a mutation that affects another feature invalidates that feature's exported `<f>Keys.all`.
- **Errors**: `httpClient` turns every failure into `ApiError` with the user-facing message already chosen (plan Appendix A.3); the global `onError` calls `notify.error` once.

## 7. Realtime

One message shape, `WebSocketMessage { action, data { messageContentType, message } }`, on the client method `ReceiveMessage`. Codes in `frontend/src/shared/api/realtime/realtime-codes.ts`: 0–2 control, 100–107 session, 200 leaderboard, 300–301 publish. Clients never call hub methods: they send REST requests (with `Ws-Connection-Id` once connected) and the backend pushes to that connection or its groups. A screen calls `realtimeClient.connect(token)`, listens with `useRealtime`, and writes pushes into the Query cache. `fe-api <CodeName>` lists the files that handle a code.

## 8. Phase 11 rules

- **No silent failures** (plan §12 rule 17, A.8 rule 6): no bare `.catch(() => {})`. Requests outside Query rethrow, call `notify.error`, set a visible state, or carry a one-line comment saying why ignoring is safe. The `silentCatches` metric per area in `kb/frontend/areas.json` tracks empty catch bodies (comment-only ones included); it must not grow.
- **One validator per rule set** (rule 18): a rule the backend also checks lives in one pure function (quiz-studio's `validateForPublish`); client results and the backend's `errors[]` render the same way, and the backend's answer is final.
- **Verify by flow and role** (rule 19): a change to a user flow updates its rows in [frontend/VERIFICATION.md](../../frontend/VERIFICATION.md).
- **Gates**: Phase 11 runs lint, tests, the Tailwind check and the build (`npm run check` in `frontend/`) plus `python3 tools/kb.py check` on pull requests (plan §13 Phase 11).

## 9. UI, copy and states

- **Look**: keep QuizMate's current look; semantic token classes only (`bg-surface`, `text-text-primary`, `bg-brand`). Landing is the one recorded exception (see `kb/frontend/overlay.json`). See the [design system](../architecture/frontend-design-system.md).
- **Components**: compose from `frontend/src/shared/ui/`; `fe-show <Name>` prints importers and the overlay judgement (current, legacy, duplicate, dead).
- **Copy**: English, in `messages.const.ts` per feature; nouns from the [glossary](../../glossary.md).
- **States**: loading, none yet, no results, error on every list ([list states](patterns/list-states.md)).
- **Review**: before handing off a screen change, apply the [UI review workflow](../architecture/frontend-ui-review.md).

## 10. Patterns

`python3 tools/kb.py exemplar <name>` prints a pattern's exemplar files.

| Pattern | Use for |
|---|---|
| [`api-module`](patterns/api-module.md) | Calling a backend operation |
| [`query-hooks`](patterns/query-hooks.md) | Key factories, queries, mutations, invalidation |
| [`page-and-container`](patterns/page-and-container.md) | Adding a screen or an embedded section |
| [`route-and-guard`](patterns/route-and-guard.md) | Adding a route, public, signed-in or role-gated |
| [`zod-form`](patterns/zod-form.md) | Forms with validation and server field errors |
| [`dialog-and-confirm`](patterns/dialog-and-confirm.md) | Form dialogs and destructive confirmation |
| [`admin-table`](patterns/admin-table.md) | Paged, filtered management tables |
| [`api-errors-and-feedback`](patterns/api-errors-and-feedback.md) | Failures, toasts, no silent catches |
| [`list-states`](patterns/list-states.md) | Loading, empty, no-results and error states |
| [`realtime-subscription`](patterns/realtime-subscription.md) | Listening to pushes and writing them into the cache |

## 11. Generated facts and their limits

`python3 tools/kb.py generate` writes `kb/frontend/{components,routes,areas}.json` and `kb/frontend/api/usage.json` from a regex scan of `frontend/src`; `check` fails when they are stale. The scanner knows `httpClient.<verb>(url)` with URLs from `api-endpoints.ts`, the `createBrowserRouter` object table, `realtime-codes.ts`, and the `@/` alias. "Unused" means no static import was found; check the file, and `kb/frontend/overlay.json`, before deleting it.

## 12. Hazards

- Guest participants have **negative** `userId`s; key session lists by `participantId`.
- `useRealtime` does not connect; the leaderboard on quiz detail gets pushes only if another screen in the tab connected.
- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.
- Backend timestamps may lack an offset; parse with `parseServerDate` (`frontend/src/lib/server-date.ts`).
- Data cached under two key factories (discover vs quizzes and curriculum) does not refresh together.
