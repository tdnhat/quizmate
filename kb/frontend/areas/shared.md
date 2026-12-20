---
kind: fe-area
area: shared
routes: []
backend_areas: [websockets, account]
exemplar: frontend/src/shared/api/http-client.ts
target: "config/, lib/, shared/{api,auth,forms,hooks,icons,notify,types,ui}"
owner: frontend
status: as-built
updated: 2026-12-21
---

## Owns

Code with no business meaning that two or more features use: configuration, pure utilities, the HTTP and realtime clients, the session, notifications, form helpers, and the shared UI kit. Layers, enforced by ESLint `no-restricted-imports` in `frontend/eslint.config.js`: `config → lib → shared → shared/ui → features`.

## Layout

- `frontend/src/config/`: `env.ts` (`API_BASE_URL`, `HUB_URL`), `api-endpoints.ts` (endpoint dictionaries per backend area; the only place URLs live), `app-routes.ts` (`APP_ROUTES`).
- `frontend/src/lib/`: `cn.ts`, `entity-id.ts`, `format.ts`, `query-string.ts`, `server-date.ts` (`parseServerDate` treats offset-less timestamps as UTC).
- `frontend/src/shared/api/`: `http-client.ts` (`httpClient`, the only axios instance; bearer token by `authMode` `user` | `guest` | `none`, `Ws-Connection-Id` header, 15 s timeout, 401 handler), `problem-details.ts` (every failure becomes `ApiError`, and known 400/409 assignment and exam business-rule details are localized), `api-error.ts` (`ApiError`, `getApiErrorMessage`), `paging.ts`.
- `frontend/src/shared/api/realtime/`: `realtime-client.ts` (`realtimeClient`, one SignalR connection per tab), `realtime-codes.ts` (`WebSocketAction`, `MessageContentType`), `use-realtime.ts`.
- `frontend/src/shared/auth/`: `token-storage.ts`, `guest-token-storage.ts`, `session.queries.ts` (`sessionKeys`, `GET auth/me`), `use-session.ts`, `permissions.ts` (`hasRole`, `isAdmin`), guards `require-auth.tsx`, `require-guest.tsx`, `require-role.tsx`.
- `frontend/src/shared/notify/`: `notify` and `AppToaster`, the only users of `react-hot-toast`.
- `frontend/src/shared/forms/`: `form-field.tsx` (`FormField`), `use-api-form-errors.ts` (`applyApiFormErrors`), `zod-messages.ts`.
- `frontend/src/shared/hooks/`, `frontend/src/shared/icons/index.ts` (lucide re-exports), `frontend/src/shared/types/`.
- `frontend/src/shared/ui/`: ui-sdk controls, Radix Slot, and composites `page-loader/`, `empty-state/`, `load-error/`, `confirm-dialog/`, `form-dialog/`, `data-table/`, `pagination/`, `row-actions/`, `search-box/`, `routed-tabs/`, `tag-input/`; default copy in `ui-messages.const.ts`.
- Styles: `frontend/src/styles/theme.css` (semantic tokens), `frontend/src/styles/tailwind.css`.

## Aqua Pop

The application, Gallery and portalled controls share the root cyan brand and focus tokens. Use pointer cursors on enabled actions and preserve text entry, dragging and disabled states. Shared Progress uses a 12px track. An omitted or null value means indeterminate progress, while zero is a known value.

Pagination hides both compact and full controls at zero results. Password visibility controls use localized action and field names for both tooltip and accessible label.

Gallery navigation shares the same URL selection between the compact menu and desktop tabs. See [layout thresholds](../../../docs/design-system/aqua-pop.md) for container widths and focus behavior.

The development gallery at `/__ui?tab=aqua` uses local samples for selection, hints, feedback, streaks and scores. Theme selection uses the app preference. See [component states](../../../docs/design-system/aqua-pop.md). Nunito Variable is for display text and Be Vietnam Pro is for reading.

Use `AnswerOption` for live and solo choice inputs. It accepts a selection but no answer key. Use `ReviewedOption` only for released answers. `AnswerFeedbackBanner` displays the supplied verdict, including partial credit. `StudyBadge` only formats a supplied label. The caller owns the score and its visibility.

## Data and state

The only query here is the session (`["session", "me"]`). `useRealtime(channel, codes, handler, { enabled, onReconnected })` registers a handler on `realtimeClient`; the connection is opened by the feature that needs it with `realtimeClient.connect(token)`.

## Routes and access

None. Guards are defined here and placed by `frontend/src/app/router.tsx`.

## Hazards

- `kb/frontend/components.json` lists unreferenced shared files (`shared/ui/form.tsx`, `switch.tsx`, `routed-tabs/`, `use-debounced-value.ts`, `zod-messages.ts`); `kb/frontend/overlay.json` records the judgement. Plan DoD 2: a composite no feature uses is adopted or removed.
- Most `unusedExports` are unused sub-parts of primitives (dropdown, sidebar, select); they are not a reason to delete the primitive.
- [Account updates](../../../frontend/src/app/use-account-updates.ts) connect when a token and user ID are present. The [leaderboard hook](../../../frontend/src/features/leaderboards/hooks/leaderboards.queries.ts) connects before subscribing when needed.
- Feature code must not import `axios`, `react-hot-toast` or `@microsoft/signalr`.

## V2 target

Maintain shared controls through ui-sdk and Radix Slot ([design system](../../architecture/frontend-design-system.md)).

## Read next

- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [List states pattern](../patterns/list-states.md)
