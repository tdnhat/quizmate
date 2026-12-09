# QuizMate backend rules

New features follow the [architecture standard](../docs/architecture/architecture-overview.md), [foundation & Pragmatic DDD](../docs/architecture/foundation-and-ddd.md), and its [feature development guide](../docs/architecture/feature-development-guide.md). Read the [backend development guide](../docs/backend-development.md) for examples from existing features and the [refactoring guidelines](../docs/architecture/refactoring-guidelines.md) when migrating one.

- Target `net8.0`. Build new features in the feature-folder layout of Quiz Reviews. Keep neighbouring legacy endpoints in their current style until their feature is migrated.
- Give each feature service its own interface extending `IFeatureService`. Inject that interface into handlers and let `AddApplication()` register it as scoped.
- Before extracting a dependency, identify the callers that share the same responsibility and check that they can reuse one contract. Name it for that capability and its resource, such as `IQuizSessionResultsReader`.
- Use explicit constructors and `private readonly` fields for injected dependencies. Pass dependencies used only by a base class directly to its constructor.
- Keep authorization at the entry point and enforce resource access in the use case, including owner, admin or session host checks where applicable. Take the caller's identity from the authenticated context. Put resource access predicates and guards in the feature service that uses them.
- Inject repository interfaces directly into services; use `IUnitOfWork` (`UnitOfWorkBase<ApplicationDbContext>` + `IDbFactory`) only as the commit and retry-safe transaction boundary (`ExecuteTransactionAsync`). Give each migrated command one owner for persistence and emit notifications reporting a persisted change only after the commit succeeds.
- Supply repositories through constructor injection. Use case methods take operation inputs and cancellation tokens.
- Define reusable SQL projections as `GetSelection()` on the response DTO in Contracts. Pass the expression directly to LINQ `Select` and keep access checks and query composition in Application.
- Suffix frontend response types with `Response`, including items returned directly in lists and paged results.
- Keep domain entities unsealed with `protected` parameterless constructors, `private` property setters, and `virtual` navigation properties (`protected set`) for EF Core lazy-loading proxies. Use `<Entity>.cs` + `<Entity>.Partial.cs` for rich aggregates; place EF mappings in per-entity `IEntityTypeConfiguration<T>` classes (`ux_` unique indexes), prefer SQL projections (`Select`) on `GetQuery()`, and add `.AsSplitQuery()` on multi-collection queries/projections.
- Propagate `CancellationToken` through handlers, services, hubs, and external clients; use `TimeProvider` instead of `DateTime.UtcNow`, `FileUpload` instead of `IFormFile` in `QuizMate.Application`, and typed responses (`Task<T>` / `ActionResult<T>`) on controllers.
- Preserve existing integration assertions during structural work. Tests named `*_KnownIssue` and `*_KnownGap` record the current behaviour. Update those expectations with the change that resolves the issue.
- Add migrations to the existing EF history. Check the startup and deployment path on the current branch because the refactor moves production migration execution to a CI bundle.
