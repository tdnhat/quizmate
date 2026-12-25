---
kind: pattern
name: entity-and-repository
applies_to: [all]
exemplar: [backend/QuizMate.Domain/Quizzes/Entities/QuizReview.cs, backend/QuizMate.Domain/Quizzes/Entities/QuizReview.Partial.cs, backend/QuizMate.Infrastructure/Repositories/Quizzes/QuizReviewRepository.cs]
architecture: backend/architecture/domain-model.md
related: [backend/patterns/ef-migration, backend/patterns/transaction-boundary, backend/patterns/domain-event]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Adding a new domain entity, aggregate root, or specialized repository in `QuizMate.Domain` and `QuizMate.Infrastructure`.

## Exemplar

`QuizReview` (`QuizReview.cs` + `QuizReview.Partial.cs`) and `QuizReviewRepository`: unsealed lazy-proxy entity with private setters, static factory, behaviour methods, and scoped `IQueryable` repository.

## Steps

1. Create `backend/QuizMate.Domain/<Area>/Entities/<Entity>.cs` deriving from `Entity`, `AuditEntity`, or `FullAuditEntity`, plus `IAggregateRoot` on aggregate roots. Keep the class **unsealed** with a `protected <Entity>() { }` parameterless constructor, `private` property setters, `virtual` navigation properties (`protected set`), and no `[Table]` attributes.
2. Put entity limits as `public const` on `<Entity>` so EF configuration and Contracts annotations share one source.
3. For rich entities with factories/state machines, add `<Entity>.Partial.cs` with static creation factories (`Submit`, `Create`), mutating methods checking invariants (throwing `BadRequestException`), and predicate helpers (`IsAuthoredBy`). Accept `DateTime` arguments rather than reading system time.
4. Create `backend/QuizMate.Domain/<Area>/Repositories/I<Entity>Repository.cs` extending `IRepository<TEntity>` for reusable or verbose scoped queries (`Get...Query`, `Find...Async`, `Exists...Async`, `Count...Async`). Keep Domain free of Contracts references by returning `IQueryable<TEntity>`, `Task<TEntity?>`, `Task<List<TEntity>>`, primitives, or Domain value records. Inject repositories as `I<Name>Repository _<name>Repo;`.
5. Implement `backend/QuizMate.Infrastructure/Repositories/<Area>/<Entity>Repository.cs` (`public sealed class ... : Repository<TEntity>(dbFactory), I<Entity>Repository`). `AddRepositories()` auto-registers it.
6. Create `backend/QuizMate.Infrastructure/Data/Configurations/<Area>/<Entity>Configuration.cs` implementing `IEntityTypeConfiguration<TEntity>` and add `DbSet<TEntity>` on `ApplicationDbContext` if queried directly.

## Checks

- `./.agents/skills/qm-verify/scripts/check-conventions.sh`
- Entities are unsealed with `virtual` navigations, change state only through behaviour methods, and each repository interface has exactly one implementation.

## Gotchas

- Never add `SaveChanges` methods to a repository.
- Never return Domain entities from API controllers; JSON serialization triggers lazy-loading queries and circular graphs.

## Related

`patterns/ef-migration`, `patterns/transaction-boundary`, `patterns/domain-event`.
