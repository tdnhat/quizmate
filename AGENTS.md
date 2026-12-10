# QuizMate repository guidance

QuizMate is an ASP.NET Core 8 API with PostgreSQL, Identity and SignalR, a React frontend, and a separate AI service. The [README](README.md) covers the local Docker stack and integration test setup.

## Where to start

| Task | Read |
| --- | --- |
| New backend feature | [Feature development guide](docs/architecture/feature-development-guide.md), with [Quiz Reviews](docs/architecture/reference-implementation.md) as the example to copy |
| Foundation & Pragmatic DDD | [Foundation and Pragmatic DDD](docs/architecture/foundation-and-ddd.md) for base entities, Unit of Work (`UnitOfWorkBase` + `IDbFactory`), repositories, partial classes and lazy loading |
| Backend changes | [Backend rules](backend/AGENTS.md) and the relevant example in the [backend development guide](docs/backend-development.md) |
| Backend refactor | [Refactoring guidelines](docs/architecture/refactoring-guidelines.md) for the migration roadmap, and the [refactor plan](docs/backend-refactor-plan.md) for completed phases |
| Next reference feature | [Quiz Leaderboard plan](docs/quiz-leaderboard-plan.md): domain event, background job, Redis and realtime |
| REST or SignalR contract changes | [React API clients](frontend/src/api), the relevant feature's API client, and the [SignalR client](frontend/src/services/signalr/hubs/quizSessionHub.ts) |

Use the [QuizMate backend change skill](skills/quizmate-backend-change/SKILL.md) when implementing or reviewing a backend change that affects a use case, its consumers, or persistence.

## Repository rules

- Inspect the current branch and existing changes before editing. Use the implementation on that branch to establish current behaviour and the refactor plan to establish intended changes.
- Preserve routes, authorization, response shapes and SignalR behaviour unless the task explicitly changes them. Trace affected frontend callers before editing a contract.
- Run local builds and project tests only when explicitly requested. Report the checks you actually ran.
- Keep credentials out of diffs and logs. Use local or test configuration for verification and check the database target before running migrations.
