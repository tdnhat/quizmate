---
kind: architecture
title: HTTP endpoints and API conventions
status: as-built
owner: backend team
updated: 2026-12-10
related: [backend/architecture/identity-and-permissions, backend/architecture/coding-conventions, backend/patterns/command-endpoint, backend/patterns/query-endpoint, backend/patterns/errors-and-status-codes]
---

Controllers in `backend/QuizMate.Api/Controllers/` own the HTTP route templates under `/api/`. Development Swagger UI is exposed at `/swagger` (document `v1`).

## Resource and route conventions

| Concern | Convention | QuizMate example |
|---|---|---|
| Resource controller | Singular `<Resource>Controller`, plural lowercase kebab-case `[Route("api/...")]` | `QuizSessionController` -> `api/quiz-sessions` |
| Nested scope | Nest child routes when parent provides access/lookup scope; constrain numeric IDs with `:int` | `GET /api/quizzes/{quizId:int}/reviews/{reviewId:int}` |
| Reads | `GET` for detail/list/views; `by-<selector>` for alternate keys; `mine` for signed-in user collections; `management` for admin lists | `GET /api/quiz-sessions/by-join-code/{joinCode}`, `GET /api/quizzes/mine` |
| Writes | `POST` create, `PUT` full replace or draft save, `PATCH` partial update, `DELETE` remove | `GET/PUT /api/auth/me`, `PATCH /api/quizzes/{id:int}/visibility` |
| Business transitions | `POST` verb sub-route after resource ID | `POST /api/quizzes/{id:int}/publish`, `POST /api/quiz-sessions/{id:int}/end` |
| Parameter binding | Explicit `[FromRoute]`, `[FromQuery]`, `[FromBody]`; convert `IFormFile` via `FormFileExtensions.ToFileUpload()` | `CreateQuiz([FromBody] CreateQuizRequest request, CancellationToken ct)` |

## Status codes and responses

- **Success:** `200 OK` (completed read or write returning payload/ID), `201 Created` (`CreatedAtAction` / `CreatedAtRoute` with `Location`), `202 Accepted` (`AcceptedAtRoute` with tracking payload for queued background work such as `PublishQuiz`), `204 No Content` (`NoContent()` for deletes or void commands).
- **Errors:** Status codes are the contract (`400` validation/invariant, `401` unauthenticated, `403` forbidden, `404` missing or hidden parent, `409` duplicate/concurrency/conflict, `429` rate limit, `499` client abort). Messages are English for developer diagnostics; clients must not parse error text unless a documented extension field (`errors`, `code`) applies.

## Changing a published route

1. Trace affected consumers in `frontend/src/shared/api/http-client.ts`, the feature API modules (`frontend/src/features/*/*.api.ts`) and `backend/QuizMate.IntegrationTests/Tests/` before changing method, path, inputs, status codes, or payloads.
2. For URL-only migrations with equivalent inputs/outputs, put the preferred route attribute first and keep the legacy route as a secondary `// Compatibility route` attribute on the same action until consumers migrate; update `kb/shared/api/overlay.json` and `kb/shared/api/changes.md`.
3. For changed semantics, add a separate action and reuse Application use cases where applicable. When an action with multiple routes is a `CreatedAtRoute` / `AcceptedAtRoute` target, set an explicit `Name = nameof(...)` on the preferred route.

## Read next

- [Command endpoint pattern](../patterns/command-endpoint.md)
- [Query endpoint pattern](../patterns/query-endpoint.md)
- [Errors and status codes pattern](../patterns/errors-and-status-codes.md)
