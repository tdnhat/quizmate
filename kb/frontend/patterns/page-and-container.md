---
kind: fe-pattern
name: page-and-container
applies_to: [all]
exemplar: [frontend/src/pages/home/quizzes/QuizDetailPage.tsx, frontend/src/features/quizzes/components/quiz-detail/QuizDetailContainer.tsx]
target: "features/<f>/containers/<name>.container.tsx + views/<name>.view.tsx, lazy route in <f>.routes.tsx — Frontend V2 plan §6, §12"
related: [frontend/patterns/route-and-guard, frontend/patterns/query-hooks, frontend/patterns/list-states]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Adding a screen or splitting a screen component that mixes data, state and markup.

## Exemplar

`QuizDetailPage.tsx` reads the route parameter, runs the query, renders skeleton, error and not-found states, then hands the quiz to `QuizDetailContainer`, which only lays out presentational parts.

## Steps

1. Page (`frontend/src/pages/...`): read params, call query hooks, render the four states, mount providers keyed by identity when state must reset (`key={quiz.id}`).
2. Container (`features/<f>/components/<screen>/<Screen>Container.tsx`): compose sections, open dialogs, call mutations, show toasts.
3. Presentational components: props in, callbacks out; no API imports, no `useQuery`, no navigation.
4. Keep files under about 300 lines; split by section, not by hook.
5. Register the route (see `route-and-guard`) and add the area prefix to `AREA_PREFIXES` in `tools/kb_frontend.py` if the file lands outside existing prefixes.

## Checks

- `python3 tools/kb.py fe-show <Page>` shows the route and its gate.
- Presentational files import nothing from `api/`, `features/*/api/` or `hooks/` with data.

## Gotchas

- Many current screens fetch inside contexts (`TakeQuizContext`, `QuizzesContext`); do not extend that, add a query hook.
- `QuizDetailPage` adds a 300 ms artificial delay and plain-text error states; use `list-states` instead when you copy it.
- Scroll reset lives in containers (`window.scrollTo`); keep it when moving markup.

## Related

- [Route and guard](route-and-guard.md)
- [Frontend UI review](../../architecture/frontend-ui-review.md)
