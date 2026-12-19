---
kind: fe-area
area: leaderboards
routes: []
backend_areas: [leaderboards, websockets]
exemplar: frontend/src/features/leaderboards/hooks/leaderboards.queries.ts
target: "features/leaderboards, live through useRealtime — Frontend V2 plan §6, Appendix A.8"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

A quiz's live leaderboard (top N players), shown inside the quiz detail page. It has no route of its own.

## Layout

Keep the quiz leaderboard caption below the heading. Use separators between players and an inline empty state inside the panel.

- Container: `frontend/src/features/leaderboards/containers/quiz-leaderboard.container.tsx` (`QuizLeaderboardContainer`, props `quizId`, `top`), exported from `frontend/src/features/leaderboards/index.ts` and rendered by `quiz-detail.container.tsx` in quizzes.
- View: `frontend/src/features/leaderboards/views/quiz-leaderboard.view.tsx` (loading, error with retry, empty, rows; highlights the current user).
- API: `frontend/src/features/leaderboards/api/leaderboards.api.ts` calls `QuizLeaderboard.GetLeaderboard`, `QuizLeaderboard.Subscribe`, `QuizLeaderboard.Unsubscribe`.
- Copy: `frontend/src/features/leaderboards/configurations/messages.const.ts`.

## Data and state

- Keys: `frontend/src/features/leaderboards/hooks/leaderboards.keys.ts` (`leaderboardsKeys.quiz(quizId, top)`).
- `useQuizLeaderboard` in `leaderboards.queries.ts` is the reference for realtime: it loads with `useQuery`, subscribes over REST on mount and unsubscribes on unmount, listens with `useRealtime(WebSocketAction.QuizLeaderboard, [QuizLeaderboardUpdated (200)], …)`, merges each push into the cache with `applyLeaderboardUpdate` (`utils/leaderboard-update.utility.ts`), and in `onReconnected` subscribes again and invalidates the query. Tests: `hooks/leaderboards.queries.test.tsx`.
- Phase 11 (plan A.8 rule 6) replaces the bare `.catch(() => {})` around subscribe and re-subscribe: a failed subscription marks the board as not live instead of being swallowed. Check `silentCatches` for this area in `kb/frontend/areas.json` after editing.

## Routes and access

Rendered only for signed-in users (the backend operations are `[Authorize]`); the container returns nothing for guests.

## Hazards

- Subscribe is a REST call that relies on the `Ws-Connection-Id` header, which `httpClient` adds only when `realtimeClient` is connected; the hook connects first when no other screen has.
- A push (`QuizLeaderboardUpdated`) is the same for every subscriber: top entries and total, no `currentUserRank`/`currentUserEntry`, and up to the broadcast size rather than the `top` shown. Never `setQueryData(payload)` directly; merge with `applyLeaderboardUpdate`. The handler ignores payloads for other `quizId`s; keep that check.
- TanStack Query notifies observers on the next tick; tests wait with `waitFor` after a push.
- The unsubscribe on unmount is best effort; ignoring its failure needs a one-line comment saying why.

## V2 target

Done for structure; Phase 11 finishes the no-silent-failure rule and the "not live" state.

## Read next

- [Realtime subscription pattern](../patterns/realtime-subscription.md)
- [Quizzes area](quizzes.md)
- [Backend leaderboards area](../../areas/leaderboards.md)
