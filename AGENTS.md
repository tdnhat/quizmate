# QuizMate repository guidance

QuizMate is an ASP.NET Core 8 API with PostgreSQL, Identity and SignalR, a React frontend, and a separate AI service. The [README](README.md) covers the local Docker stack and integration test setup.

## Where to start

| Task | Read |
| --- | --- |
| Backend changes | [Backend rules](backend/AGENTS.md) and the relevant example in the [backend development guide](docs/backend-development.md) |
| Backend refactor | [Refactor plan](docs/backend-refactor-plan.md) for the approved phase and scope |
| REST or SignalR contract changes | [React API clients](frontend/src/api), the relevant feature's API client, and the [SignalR client](frontend/src/services/signalr/hubs/quizSessionHub.ts) |

Use the [QuizMate backend change skill](skills/quizmate-backend-change/SKILL.md) when implementing or reviewing a backend change that affects a use case, its consumers, or persistence.

## Repository rules

- Inspect the current branch and existing changes before editing. Use the implementation on that branch to establish current behaviour and the refactor plan to establish intended changes.
- Preserve routes, authorization, response shapes and SignalR behaviour unless the task explicitly changes them. Trace affected frontend callers before editing a contract.
- Run local builds and project tests only when explicitly requested. Report the checks you actually ran.
- Keep credentials out of diffs and logs. Use local or test configuration for verification and check the database target before running migrations.
