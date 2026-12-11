# Frontend digest

The one frontend page to read whole. Retrieve everything else through the CLI: `python3 tools/kb.py fe-area <key>`, `fe-routes [prefix]`, `fe-api [text] [--uncalled]`, `fe-show <Component|hook|pattern>`, `fe-search <words>`, and `exemplar <pattern>`. Rules and file formats: [kb/README.md](../README.md). Backend orientation: [backend digest](../digest.md).

This knowledge base describes the frontend **as built** on this branch. Where the code is due to change, pages name the target from the [Frontend V2 plan](../../docs/frontend-v2-plan.md) and say so; they never describe planned code as if it existed.

## 1. What this is

`frontend/` is a single-page React 18 + TypeScript app built by Vite 6, styled with Tailwind 4 and shadcn/ui on Radix primitives. It talks to the backend over one axios instance and one SignalR connection type. There is no test suite; `npm run lint` (ESLint flat config) and `npm run build` (`tsc -b && vite build`) are the only static checks. Per `AGENTS.md`, run them only when asked.

| Concern | Library | Where |
|---|---|---|
| Routing | react-router-dom 7 (declarative `<Routes>`) | `frontend/src/App.tsx`, `frontend/src/components/auth/AuthenticatedApp.tsx` |
| Server state | TanStack Query 5 (`staleTime` 5 min, `retry` 1) | `frontend/src/main.tsx` |
| HTTP | axios, base `VITE_API_URL + /api`, 10 s timeout | `frontend/src/api/index.ts` |
| Realtime | `@microsoft/signalr`, `/hubs/websocket` | `frontend/src/services/signalr/hubs/webSocketHub.ts` |
| Forms | react-hook-form + zod (auth, settings, legacy quiz form) | `frontend/src/components/ui/form.tsx` |
| Feedback | react-hot-toast; `<Toaster>` inside `MainLayout` only | `frontend/src/layouts/MainLayout.tsx` |
| UI kit | shadcn/ui copies in `components/ui`, lucide icons, framer-motion | `frontend/components.json` |

## 2. Areas

Frontend areas group files by what the user does, not by folder: a page under `pages/`, its components under `features/`, and its API module under `api/` belong to one area. `tools/kb_frontend.py` holds the path-to-area table (`AREA_PREFIXES`); `fe-area <key>` prints metrics, routes and backend operations per area.

| Key | Scope | Backend areas |
|---|---|---|
| `app-shell` | Providers, route tree, layouts, navbar, auth gate, 404 | — |
| `shared` | `components/ui`, shared components, axios instance, realtime client, utilities | `websockets` |
| `auth` | Login, register, current user (`AuthContext`) | `account` |
| `settings` | Profile, avatar, password | `account` |
| `landing` | Public marketing page at `/` | — |
| `discover` | Signed-in home (`/home`) | `categories`, `quizzes` |
| `categories` | Category browse and detail, admin category management | `categories`, `quizzes` |
| `library` | The user's quizzes, saved quizzes, hosted sessions | `quizzes`, `quiz-sessions` |
| `quizzes` | Quiz browse, detail, take, results, leaderboard | `quizzes`, `results`, `leaderboards` |
| `quiz-studio` | Create/edit drafts, AI draft, image upload, publish | `quizzes` |
| `quiz-sessions` | Host, join (users and guests), participate, session report | `quiz-sessions`, `websockets` |

`quizzes`, `quiz-studio` and `quiz-sessions` all live under `frontend/src/features/quizzes` today; the V2 plan splits them into separate feature folders.

## 3. Layout and layers

```text
main.tsx      QueryClientProvider > BrowserRouter > AuthProvider > CategoriesProvider > QuizzesProvider > App
App.tsx       route tree; protected routes are mounted by AuthenticatedApp
pages/        one component per route; fetches with useQuery or wraps a context provider
features/<f>/ api/ components/ contexts|context/ hooks/ schemas/ types/ utils/ (each optional)
components/   ui/ (shadcn copies), shared/ (Navbar, sidebar, Pagination, loaders), auth/ (AuthenticatedApp)
api/          axios instance + category, quiz, leaderboard, result, user modules
services/     signalr/hubs: WebSocketHubConnection and QuizSessionHubConnection
hooks/ lib/ utils/ types/   viewport hooks, cn(), localStorage helpers, shared types
```

No lint rule enforces layers. In practice `components/ui` imports nothing from features, pages import features, and features import each other freely (for example `library` imports `quizzes/services/quizPublisher.ts`). The V2 plan (§5.1) introduces `config → lib → shared → shared/ui → features → layouts → app` with ESLint zones. Until then: **do not add new imports from `components/ui` into features' internals, and do not add new cross-feature imports except through a feature's `index.ts`.**

## 4. Routes and auth

`fe-routes` prints the composed table (22 routes). Shape:

- `/` landing (no layout). Everything else sits under `MainLayout` (fixed navbar, toaster).
- `/login`, `/register` under `AuthLayout`; `/join/:joinCode`, `/quizzes/participate/:sessionId` are public so guests can play; `/404` is public.
- `/*` mounts `AuthenticatedApp`, which shows a loader while `useAuth().isLoading`, redirects to `/login` with `state.from` when signed out, then renders its own `<Routes>` under `HomeLayout` (sidebar). Every route it declares is **auth-gated** (`gate: AuthenticatedApp` in `kb/frontend/routes.json`).
- No role guard exists: `/admin/categories` checks `user.role` inside the page and redirects to `/home`. Unknown signed-in paths render an empty `HomeLayout`.

The token lives in `localStorage["token"]`, read by the axios request interceptor. A 401 with a token removes it and hard-navigates to `/login`. Guest players carry a per-session token in `sessionStorage` (`quizmate:guest-session:<id>`), passed as an explicit `Authorization` header by the quiz-session calls.

## 5. Data and the backend

- **API modules** are plain async functions returning `response.data`, in two homes: `frontend/src/api/*.ts` and `features/<f>/api/`. One stray call lives in a component (`AIQuizDialog.tsx`) and one in a hook (`useParticipateQuiz.ts`).
- **Every call site is joined to a backend operation**: `fe-api <text>` lists them, `python3 tools/kb.py show <operationId>` prints the frontend callers under the backend contract, and `fe-api --uncalled` lists backend operations no frontend code uses (reviews, result history, session close and results, image deletes, admin quiz list). Before changing a backend contract, run `show <operationId>` and update every caller.
- **Query keys** are inline arrays, not factories, and they disagree (`["quiz", slug, userId]` vs `["quiz", slug]`; `["isQuizSaved", …]` read but `["isSaved", …]` written). The one factory is `quizLeaderboardQueryKey` in `useQuizLeaderboard.ts`; copy it. Invalidation lists are copied between mutations.
- **Server data in context.** Ten context providers wrap queries or local state (`CategoriesContext`, `QuizzesContext`, `LibraryContext`, `TakeQuizContext`, `HostQuizContext`, …). Three sit at the app root, so their queries run on every page.
- **Errors** are parsed ad hoc: `getAccountConflict` (auth), `toLiveSessionError` (sessions), `toPublishFailure` (publish). Backend errors are RFC 7807 `ProblemDetails` (see [errors pattern](../patterns/errors-and-status-codes.md)).

## 6. Realtime

One message shape, `WebSocketMessage { action, data { senderId, messageContentType, message } }`, arrives on the client method `ReceiveMessage`. `WebSocketHubConnection` routes by `MessageContentType` (0–2 control, 100–107 session, 200 leaderboard, 300–301 publish) and reports the connection id from the `WsConnected` (2) message. Clients never call hub methods: they send REST requests with the `Ws-Connection-Id` header (`hub.requestHeaders()`) and the backend pushes results to that connection. Each feature opens its own connection (leaderboard, publisher, session); the V2 plan replaces that with one client per tab. `fe-api <CodeName>` lists the files that handle a code.

## 7. UI, copy and states

- **Look.** QuizMate's cyan brand is hardcoded (`cyan-*`, `gray-*`, `slate-*` classes, counted as `paletteClasses` per area). Frontend V2 keeps the current look and moves values into semantic tokens; see the [design system](../architecture/frontend-design-system.md). Do not restyle while fixing behaviour.
- **Components.** Build from `components/ui`. Duplicates exist (three `QuizCard`, per-feature `ErrorState`/`LoadingState`/`ScoreBadge`); `kb/frontend/overlay.json` marks which copy is current, legacy, duplicate or dead, and `fe-show <Name>` prints it.
- **Copy.** Mostly English with Vietnamese in 15 files (session flows, library). No string constants file. Use the [glossary](../../glossary.md) for nouns.
- **States.** Lists have skeletons (`QuizSkeleton`, `CategorySkeleton`) but error and empty states vary per screen. See [list states](patterns/list-states.md).
- **Review.** Before handing off a screen change, apply the [UI review workflow](../architecture/frontend-ui-review.md).

## 8. Patterns

`python3 tools/kb.py exemplar <name>` prints a pattern's exemplar files.

| Pattern | Use for |
|---|---|
| [`api-module`](patterns/api-module.md) | Calling a backend operation |
| [`query-hooks`](patterns/query-hooks.md) | Reading and changing server state with TanStack Query |
| [`page-and-container`](patterns/page-and-container.md) | Adding a screen |
| [`route-and-guard`](patterns/route-and-guard.md) | Adding a route, public or signed-in |
| [`zod-form`](patterns/zod-form.md) | Forms with validation and server field errors |
| [`dialog-and-confirm`](patterns/dialog-and-confirm.md) | Form dialogs and destructive confirmation |
| [`admin-table`](patterns/admin-table.md) | Paged, filtered management tables |
| [`api-errors-and-feedback`](patterns/api-errors-and-feedback.md) | Turning failures into messages and toasts |
| [`list-states`](patterns/list-states.md) | Loading, empty, no-results and error states |
| [`realtime-subscription`](patterns/realtime-subscription.md) | Listening to pushes and writing them into the cache |

## 9. Generated facts and their limits

`python3 tools/kb.py generate` writes `kb/frontend/{components,routes,areas}.json` and `kb/frontend/api/usage.json` from a regex scan of `frontend/src`; `check` fails when they are stale. The scanner knows the `api.<verb>(url)` call shape, the `postLive` wrapper (`HTTP_WRAPPERS`), `<Route>` JSX, and the `@/` alias. A call through any other wrapper or a URL held in a variable shows up as `dynamic`, not as a guess. "Unused" means no static import was found; check the file before deleting it.

## 10. Hazards

- Login and register responses are flat (`UserResponse` with `token`); `AuthContext` reads `result.user` and survives only because it refetches `auth/me` afterwards.
- Guest participants have **negative** `userId`s; key session lists by `participantId`.
- Session enums in `features/quizzes/types/quizSession.ts` lag the backend (`WaitingToStart`, `Paused` do not exist server-side).
- The quiz list sends filters the backend ignores (`categoryId`, `searchText`, `limit`); check `dtos.json` (`python3 tools/kb.py show ListQuizzesRequest`) before adding one.
- The 10 s axios timeout is shorter than the AI draft's 30 s upstream timeout.
- Backend timestamps may lack an offset; parse them as UTC.
- `QuizzesProvider` and `CategoriesProvider` wrap the whole app, including the landing page.
