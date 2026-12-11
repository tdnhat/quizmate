# QuizMate repository guidance

QuizMate is an ASP.NET Core 8 API with PostgreSQL, Identity and SignalR, a React frontend, and a separate AI service. The [README](README.md) covers the local Docker stack and integration test setup.

## Where to start

| Task | Read |
| --- | --- |
| Domain terms & naming | [Glossary](glossary.md): one word per idea across code, routes, docs and UI. Add a term there before using it in code |
| Backend orientation & KB lookup | [Backend digest](kb/digest.md) and `python3 tools/kb.py search\|show\|resolve\|area\|exemplar` ([KB rules](kb/README.md)) |
| Frontend orientation & KB lookup | [Frontend digest](kb/frontend/digest.md) and `python3 tools/kb.py fe-area\|fe-routes\|fe-api\|fe-show\|fe-search\|exemplar`; frontend [patterns](kb/frontend/patterns) |
| New backend feature | [Command endpoint](kb/patterns/command-endpoint.md), [Query endpoint](kb/patterns/query-endpoint.md), and [Entity & repository](kb/patterns/entity-and-repository.md) patterns |
| Foundation & Pragmatic DDD | [Domain model](kb/architecture/domain-model.md) and [Persistence](kb/architecture/persistence.md) for base entities, `UnitOfWorkBase` + `IDbFactory`, repositories, partial classes, and lazy loading |
| Backend changes | [Backend rules](backend/AGENTS.md) and [Backend development guide](docs/backend-development.md) |
| Coding & query standards | [Coding conventions](kb/architecture/coding-conventions.md) for formatting, naming, shared services, and LINQ vs raw SQL |
| Backend refactor & ADRs | [Architecture decisions](kb/architecture/decisions.md) and [refactor plan](docs/backend-refactor-plan.md) |
| HTTP endpoint design, naming, or URL migration | [QuizMate API endpoints skill](skills/quizmate-api-endpoints/SKILL.md) and [HTTP endpoint conventions](kb/architecture/api-endpoints.md) |
| Frontend V2 foundation & architecture (proposed) | [Frontend V2 plan](docs/frontend-v2-plan.md) and [ADR 0006](docs/adr/0006-frontend-foundation-from-reference-design-system.md) |
| Astryx adoption and shadcn/ui migration | [Astryx skill](skills/quizmate-astryx/SKILL.md) and [frontend design system](kb/architecture/frontend-design-system.md) |
| Frontend screens, interactions, and UI review | [Frontend UI review workflow](kb/architecture/frontend-ui-review.md) and [unslop-anything](skills/unslop-anything/SKILL.md) |
| REST or SignalR contract changes | `python3 tools/kb.py show <operationId>` (lists frontend callers), [React API clients](frontend/src/api), the relevant feature's API client, and the SignalR hub clients ([webSocketHub.ts](frontend/src/services/signalr/hubs/webSocketHub.ts), [quizSessionHub.ts](frontend/src/services/signalr/hubs/quizSessionHub.ts)) |

Use the [QuizMate backend change skill](skills/quizmate-backend-change/SKILL.md) when implementing or reviewing a backend change that affects a use case, its consumers, or a frontend contract, the [QuizMate EF migration skill](skills/quizmate-ef-migration/SKILL.md) when modifying domain entities, mappings, indexes, or EF migrations, and the [QuizMate draft/publish skill](skills/quizmate-draft-publish/SKILL.md) when designing or reviewing Draft/Publish versioning and lifecycle behaviour.

## Repository rules

- Inspect the current branch and existing changes before editing. Use the implementation on that branch to establish current behaviour and the refactor plan to establish intended changes.
- Preserve routes, authorization, response shapes and SignalR behaviour unless the task explicitly changes them. Trace affected frontend callers before editing a contract.
- Follow the [Astryx workflow](kb/architecture/frontend-design-system.md) for the V2 UI migration. Check which component family the affected surface currently uses before editing.
- For UI reviews and before handing off a change to a screen, shared UI component, or user interaction, apply [unslop-anything](skills/unslop-anything/SKILL.md) in `review` mode to the affected scope. Follow the [frontend UI review workflow](kb/architecture/frontend-ui-review.md) for evidence and when to apply fixes.
- Run local builds and project tests only when explicitly requested. Report the checks you actually ran.
- Keep credentials out of diffs and logs. Use local or test configuration for verification and check the database target before running migrations.
