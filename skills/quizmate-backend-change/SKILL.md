---
name: quizmate-backend-change
description: Implement or review a QuizMate backend change that affects an HTTP or SignalR use case, persistence, shared services, or a frontend contract. Use during feature work, refactoring, and code review in QuizMate.Domain, QuizMate.Contracts, QuizMate.Application, QuizMate.Infrastructure, or QuizMate.Api.
---

# QuizMate backend change

Apply [Backend naming conventions](references/naming.md) alongside [Pitfalls and architecture gates](references/pitfalls-and-gates.md) before editing and before wrapping up. Start with the feature's existing vocabulary, then apply these conventions to new or moved symbols.

For new or renamed HTTP routes, also use the [QuizMate API endpoints skill](../quizmate-api-endpoints/SKILL.md).

1. **Orient & read rules:** From the repository root, read `kb/digest.md`, `backend/AGENTS.md`, and `kb/architecture/coding-conventions.md` (use `python3 tools/kb.py` to query endpoints, entities, DTOs, areas, and exemplars). Follow `kb/patterns/` for new features, `docs/backend-development.md` for existing features, and `kb/architecture/decisions.md` + `docs/backend-refactor-plan.md` for architecture history.
2. **Trace the flow & contracts:** Follow the endpoint or hub event end-to-end (controller/hub -> request DTO -> dispatcher -> handler -> service -> repository -> DB). Trace affected React callers and integration assertions for routes, status codes (`400/401/403/404/409`), and SignalR/persisted effects.
3. **Reuse shared services & permissions:** Check existing area-root `IFeatureService` helpers, realtime extensions, and permission checkers (e.g., `IQuizPermissionChecker`) before duplicating rules. Extract a shared service only when 2+ callers share one contract. Keep cross-feature permissions in an injectable `: IFeatureService` permission checker (`internal interface`), and never inject `IUnitOfWork` into query or permission services. Remember: services injected into `public` Hangfire jobs must be `public interface` (registered explicitly in `DependencyInjection.cs`), not `: IFeatureService`.
4. **Build queries cleanly:** Apply access scope in SQL first. Default to pure EF Core LINQ on `GetQuery()` with `DTO.GetSelection()`, `.AsNoTracking()`, `.AsSplitQuery()` on multi-collection projections, batched ID lookups, and deterministic `.ThenBy(e => e.Id)` before pagination. Use parameterized raw SQL inside a repository method only when LINQ cannot express or optimize the query, and comment why.
5. **Structure commands & async side effects:** Validate existence, access, and domain invariants via entity behaviour methods before saving. Inherit `FullAuditEntity` if `UpdatedAt` is tracked. Pass `cancellationToken: cancellationToken` (named) to `IUnitOfWork.ExecuteTransactionAsync` and load tracked entities inside the callback. Defer cross-transaction work via lightweight `IDomainEvent` records + transaction-aware `IBackgroundJobManager`, publishing notifications only after commit.
6. **Handle schema & migrations separately:** If the change modifies entities, configurations, indexes, or seed data, follow the [QuizMate EF migration skill](../quizmate-ef-migration/SKILL.md).
7. **Format & self-audit before reporting:** Follow `backend/.editorconfig` (explicit constructors, `_field`, leading-comma multiline wrapping, `TimeProvider`, `FileUpload`), then run `./skills/quizmate-backend-change/scripts/check-conventions.sh`. Obey `AGENTS.md`: run `dotnet build` / `dotnet test` only when explicitly requested, and report only checks actually run.
