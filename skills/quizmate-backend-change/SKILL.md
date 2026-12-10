---
name: quizmate-backend-change
description: Implement or review a QuizMate backend change that affects an HTTP or SignalR use case, persistence, or a frontend contract. Use during feature migration and when adding endpoints to features that already use CQRS.
---

# QuizMate backend change

When adding or reviewing names, use [Backend naming conventions](references/naming.md). Start with the feature's existing vocabulary, then apply the conventions to new or explicitly renamed symbols.

1. **Orient & read rules:** From the repository root, read `backend/AGENTS.md`. For a new feature, follow `docs/architecture/feature-development-guide.md`; for an existing feature, read `docs/backend-development.md`; for refactors, check the target phase in `docs/backend-refactor-plan.md` against the current branch.
2. **Trace the flow & contracts:** Follow the endpoint or hub event from route and authorization through request DTO, dispatcher, handler, service, and repository to the database. Trace affected React callers and integration assertions for responses, failure statuses, and broadcast or persisted side effects.
3. **Reuse before adding code:** Check existing area-root `IFeatureService` helpers, realtime extensions, and permission checkers before duplicating logic across features. Extract a shared service only when 2+ callers share one contract, and never inject `IUnitOfWork` into query or permission services.
4. **Build queries cleanly:** Scope resource access in SQL using permission filters. Default to pure EF Core LINQ with `DTO.GetSelection()`, `.AsNoTracking()`, `.AsSplitQuery()` on multi-collection projections, batched ID lookups, and deterministic tie-broken sorting before pagination. Use parameterized raw SQL inside a repository method only when LINQ cannot express or optimize the query, and comment why.
5. **Structure commands & async side effects:** Validate existence, access, and domain state before mutating through entity behaviour methods. Commit once via `IUnitOfWork`, defer cross-transaction work via lightweight `IDomainEvent` records + transaction-aware `IBackgroundJobManager` jobs, and publish realtime or external notifications only after commit succeeds.
6. **Check formatting & verify:** Follow `backend/.editorconfig` (explicit constructors, leading-comma multiline wrapping, `CancellationToken`, `TimeProvider`, `FileUpload`). Review the diff against API contracts and tests, note any intentional contract changes, include failure coverage when changing transaction or notification boundaries, and report only checks actually run.
