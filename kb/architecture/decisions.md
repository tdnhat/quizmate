---
kind: architecture
title: Architecture decisions and refactor status
status: as-built
owner: backend team
updated: 2026-12-19
related: [architecture/overview, architecture/persistence, architecture/identity-and-permissions, architecture/jobs-and-realtime]
---

## ADR index (`docs/adr/`)

| ADR | Decision | Status | Summary |
|---|---|---|---|
| [ADR 0001](../../docs/adr/0001-layered-application-and-cqrs.md) | Layered .NET 8 backend + CQRS | Accepted | Split into `Domain`, `Contracts`, `Application`, `Infrastructure`, `Api`; thin controllers/hub dispatching commands/queries; `GetSelection()` on DTOs; `IImageStorage` abstraction. |
| [ADR 0002](../../docs/adr/0002-integer-entity-ids-and-coordinated-release.md) | Integer entity IDs | Accepted (cutover pending at decision time) | PostgreSQL identity `int` keys for entities and `AppUser`, keeping slugs, join codes, connection IDs, and storage keys as strings. Requires coordinated API + React release and migration bundle. |
| [ADR 0003](../../docs/adr/0003-quiz-visibility-and-read-contracts.md) | Quiz visibility & player DTOs | Accepted | Player-facing reads (`TakeQuizResponse`) exclude answer correctness/explanations; private quizzes return `404` to non-owners/non-admins. |
| [ADR 0004](../../docs/adr/0004-atomic-answer-and-completion-writes.md) | Atomic answers & counters | Partially superseded by ADR 0005 | Live session answer unique index (`ux_quiz_session_answers_...`) remains Accepted; stored `Quiz.Completions` counter and `QuizCompletedDomainEvent` were retired. |
| [ADR 0005](../../docs/adr/0005-derived-values-and-rebuildable-caches.md) | Computed derived values & Redis caches | Accepted | Compute `QuestionCount`, `Rating`, and `Completions` in SQL queries rather than stored columns; store rankings in rebuildable Redis sorted sets updated via `ResultSubmittedDomainEvent` + `UpdateQuizLeaderboardJob`. |
| [ADR 0006](../../docs/adr/0006-frontend-foundation-from-reference-design-system.md) | Frontend structure | Partially superseded | Keep feature boundaries and branding. See [current UI dependencies](frontend-design-system.md) for the replacement of Astryx. |

## Refactoring status

Phases 0–6 of the backend refactor (its plan was removed from `docs/` once complete; see git history) and the follow-up Pragmatic DDD / Draft-Publish work moved every area (`Account`, `Categories`, `Quizzes`, `QuizSessions`, `Results`, `Leaderboards`, `WebSockets`) to the canonical CQRS + `UnitOfWorkBase` + `IEntityTypeConfiguration` layout.

- `LegacyLayoutTests` was retired once all areas migrated; the `QuizMate.ArchitectureTests` project was later removed as well; layer and layout rules are now kept by convention and review.
- Compatibility routes have been removed from controllers; all endpoints follow canonical REST templates in `kb/api/catalog.json`.

## Read next

- [Architecture overview](overview.md)
- [Draft/Publish pattern](../patterns/draft-publish.md)
