---
kind: fe-area
area: shared
routes: []
backend_areas: [websockets]
exemplar: frontend/src/services/signalr/hubs/webSocketHub.ts
target: "shared/{api,auth,notify,forms,hooks,types,icons,ui} and lib/ — Frontend V2 plan §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Code with no business meaning that two or more areas use: the shadcn/ui kit, shared components, the axios instance, the realtime connection, and small utilities.

## Layout

- `frontend/src/components/ui/`: 27 shadcn/ui components (Radix + `class-variance-authority`). Edit a component here only to fix it for every caller.
- `frontend/src/components/shared/components/`: `Pagination.tsx`, `NoQuizzesFound.tsx`, `ErrorMessage.tsx`, loaders, Embla carousel.
- `frontend/src/api/index.ts`: the axios instance `api` (base URL, token interceptor, 401 redirect).
- `frontend/src/services/signalr/hubs/webSocketHub.ts`: `WebSocketHubConnection`, `MessageContentType`, `WS_CONNECTION_ID_HEADER`.
- `frontend/src/lib/utils.ts` (`cn()` and helpers), `frontend/src/utils/local-storage.ts`, `frontend/src/utils/entity-id.ts`, `frontend/src/hooks/use-mobile.ts`.

## Data and state

`api` attaches `Authorization: Bearer <localStorage token>` unless the caller set one (guest calls do). `WebSocketHubConnection` connects to `${VITE_API_URL}/hubs/websocket` with the token as `access_token`, retries 5 times, and dispatches `ReceiveMessage` by `messageContentType`.

## Routes and access

None.

## Hazards

- `components/ui/carousel.tsx` and `components/ui/alert-dialog.tsx` are barely used; the app's carousel is `components/shared/components/EmblaCarousel/`.
- The request interceptor's error branch does not return the rejection.
- `api/index.ts` falls back to `https://localhost:5118`, `webSocketHub.ts` to an `http` URL; set `VITE_API_URL`.
- `style.css` holds the default shadcn tokens plus carousel CSS; brand colours are not tokens yet.

## V2 target

`shared/api/http-client.ts` normalises every failure to one `ApiError`; `shared/api/realtime/` owns one connection per tab with `useRealtime`; `shared/ui` wraps Astryx (plan §5.2, §7.2, [design system](../../architecture/frontend-design-system.md)).

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
