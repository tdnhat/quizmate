---
name: quizmate-frontend-feature
description: Build or modify QuizMate React screens, forms, navigation and TanStack Query flows, including API integration and cache refresh after mutations.
---

# Implement a frontend flow

Start with `kb/frontend/digest.md`, `python3 -B tools/kb.py fe-area <feature>` and the operation from `fe-api` or `show`. Check the current DTO and status code. Use curriculum-management for list and dialog structure, reviews for write feedback and assignments for user-scoped keys.

## Follow the data

1. Find an existing feature hook or API before adding one. Reuse the owning feature's public export. Discover shares popular quizzes and the curriculum subject list. A local select can reshape a shared response without changing the cache shape.
2. Keep paths in `frontend/src/config/api-endpoints.ts`. Model actual nullability, enums, paging and 204 responses. Use httpClient and the appropriate auth mode per `kb/frontend/patterns/api-module.md`. Keep toast and navigation decisions out of API functions.
3. Extend the feature key factory with every response-changing input, including account identity for private data. Map each write to its affected detail, lists, aggregates and other screens. For ID-only writes invalidate those keys. Preserve immediate responses such as updated session tokens.
4. For realtime hints inspect `frontend/src/app/use-account-updates.ts`. A permission change may require clearing private records while revalidating an in-progress attempt without discarding local edits. Cover reconnect, duplicate hints and account switches where relevant.

## Compose the screen

- Use the router's lazy entry for a new route. Expose cross-feature imports through index.ts only when consumed. Keep session, query, navigation and mutation coordination in the container. Give named views in views/*.view.tsx props, callbacks and local UI state.
- Look up existing components via `fe-search` and `kb/architecture/frontend-design-system.md`. Follow the matching card in `kb/frontend/patterns/` for forms, dialogs or tables. Preserve keyboard focus, accessible names, mobile layout and distinguish loading, empty, forbidden and retry states.
- Give each failure one owner. When a local handler displays a mutation error, use skipGlobalError to suppress duplicate feedback. Check field errors and whether the dialog retains the draft.
- Add tests for the user-visible result and the relevant stale state or failure. Record visual verification and pending checks in `frontend/VERIFICATION.md`. Follow AGENTS.md for KB sync and project test authorization.
