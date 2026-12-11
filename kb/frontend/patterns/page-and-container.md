---
kind: fe-pattern
name: page-and-container
applies_to: [all]
exemplar: [frontend/src/features/curriculum-management/lazy.ts, frontend/src/features/curriculum-management/containers/curriculum-management.container.tsx, frontend/src/features/curriculum-management/views/subject-table.view.tsx, frontend/src/features/curriculum-management/index.ts]
target: "containers compose, views render; lazy.ts for routes, index.ts for other features — Frontend V2 plan §6, §12 rules 7 and 16"
related: [frontend/patterns/route-and-guard, frontend/patterns/query-hooks, frontend/patterns/list-states]
owner: frontend
status: as-built
updated: 2026-12-11
---

## When

Adding a screen, or a section another feature embeds.

## Exemplar

Curriculum management: `lazy.ts` exports `CurriculumManagementPage = lazy(() => import('./containers/curriculum-management.container'))`; the container calls the query hooks, the reducer, `notify` and the dialogs; `SubjectTableView` receives rows and callbacks and imports nothing from `api/` or `hooks/`. `index.ts` exports only what other features need (keys and types).

## Steps

1. Feature folder (glossary name): `api/`, `models/{request,response,view}/`, `configurations/`, `hooks/`, `containers/`, `views/`, `index.ts`, `lazy.ts`; add `mappers/` or `utils/` only when needed.
2. One container per page or dialog with behaviour, `<name>.container.tsx`, default-exported when it is a route.
3. Views `<name>.view.tsx`: props in, callbacks out, local UI state only, copy from `messages.const.ts`, semantic token classes only.
4. Route pages go in `lazy.ts`; `frontend/src/app/router.tsx` imports only from `@/features/<f>/lazy`.
5. Embedded sections (for example `QuizLeaderboardContainer`, `QuizReviewsContainer`) are exported from `index.ts`; other features never deep-import.
6. A container over about 300 lines gets its markup split into views.

## Checks

- `npm run lint` passes the boundary rules (run only when asked).
- `python3 tools/kb.py fe-area <f>` shows the new containers and routes after `generate`.

## Gotchas

- Quiz-sessions and the quiz-studio container still render markup in containers; do not copy that shape.
- Landing keeps a legacy `components/` folder; new code uses `views/`.

## Related

- [Route and guard](route-and-guard.md)
- [List states](list-states.md)
