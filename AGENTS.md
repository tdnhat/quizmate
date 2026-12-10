# QuizMate repository guidance

QuizMate is an ASP.NET Core 8 API with PostgreSQL, Identity and SignalR, a React frontend, and a separate AI service. The [README](README.md) covers the local Docker stack and integration test setup.

## Where to start

| Task | Read |
| --- | --- |
| New backend feature | [Feature development guide](docs/architecture/feature-development-guide.md) and [reference implementations](docs/architecture/reference-implementation.md) |
| Foundation & Pragmatic DDD | [Foundation and Pragmatic DDD](docs/architecture/foundation-and-ddd.md) for base entities, Unit of Work (`UnitOfWorkBase` + `IDbFactory`), repositories, partial classes and lazy loading |
| Backend changes | [Backend rules](backend/AGENTS.md) and the relevant example in the [backend development guide](docs/backend-development.md) |
| Coding & query standards | [Coding conventions](docs/architecture/coding-conventions.md) for formatting, naming, shared services, and LINQ vs raw SQL |
| Backend refactor | [Refactoring guidelines](docs/architecture/refactoring-guidelines.md) for the migration roadmap, and the [refactor plan](docs/backend-refactor-plan.md) for completed phases |
| HTTP endpoint design, naming, or URL migration | [QuizMate API endpoints skill](skills/quizmate-api-endpoints/SKILL.md) and [HTTP endpoint conventions](docs/architecture/api-endpoints.md) |
| REST or SignalR contract changes | [React API clients](frontend/src/api), the relevant feature's API client, and the SignalR hub clients ([webSocketHub.ts](frontend/src/services/signalr/hubs/webSocketHub.ts), [quizSessionHub.ts](frontend/src/services/signalr/hubs/quizSessionHub.ts)) |

Use the [QuizMate backend change skill](skills/quizmate-backend-change/SKILL.md) when implementing or reviewing a backend change that affects a use case, its consumers, or a frontend contract, the [QuizMate EF migration skill](skills/quizmate-ef-migration/SKILL.md) when modifying domain entities, mappings, indexes, or EF migrations, and the [QuizMate draft/publish skill](skills/quizmate-draft-publish/SKILL.md) when designing or reviewing Draft/Publish versioning and lifecycle behaviour.

## Repository rules

- Inspect the current branch and existing changes before editing. Use the implementation on that branch to establish current behaviour and the refactor plan to establish intended changes.
- Preserve routes, authorization, response shapes and SignalR behaviour unless the task explicitly changes them. Trace affected frontend callers before editing a contract.
- Run local builds and project tests only when explicitly requested. Report the checks you actually ran.
- Keep credentials out of diffs and logs. Use local or test configuration for verification and check the database target before running migrations.
