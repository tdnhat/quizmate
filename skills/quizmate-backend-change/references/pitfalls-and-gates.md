# QuizMate backend pitfalls and architecture gates

Quick checklist of high-signal compiler, runtime, and `QuizMate.ArchitectureTests` rules to verify before finishing any backend change.

## 1. DI registration and accessibility (`CS0051` / `CS0061`)

| Case | Rule | Avoid |
| --- | --- | --- |
| Feature or shared area service (`IFeatureService`) | Declare `internal interface I... : IFeatureService` and let `AddApplication()` auto-register it as Scoped. Implement **exactly one** interface extending `IFeatureService` per class | `public interface` extending `internal IFeatureService` (`CS0061`) |
| Service injected into a Hangfire `BaseJob` | Jobs are `public class` with `public` ctors, so injected interfaces must be `public interface` (without `: IFeatureService`) and registered explicitly in `QuizMate.Application/DependencyInjection.cs` | Injecting an `internal` `: IFeatureService` contract into a `public` job (`CS0051`) |
| Entry points (`Controller` / `Hub`) | Inject only `ICommandDispatcher`, `IQueryDispatcher`, `ILogger<T>` (`LayerTests.ControllersAndHubs_InjectOnlyDispatchers`) | Injecting repositories, DbContext, or feature services into controllers |

## 2. Domain entities, events, and audit fields

- **Audit base class:** Inherit `AuditEntity` for `CreatedAt` only; inherit `FullAuditEntity` whenever `UpdatedAt` is needed (`AuditSaveChangesInterceptor` stamps both automatically).
- **Proxy requirements (`ReferenceLayoutTests.Entities_SupportLazyLoadingProxies`):** Entities must be unsealed, have a `public` or `protected` parameterless constructor, `private` property setters, `virtual` navigation properties (`protected set`), and zero `[Table]` attributes (`ReferenceLayoutTests.DomainEntities_HaveNoEfTableAttributes`).
- **Domain events:** Must be `record`s carrying IDs/values only (no entity types); handlers belong in `QuizMate.Application/DomainEventHandlers/` named `<Event>Handler` (`ReferenceLayoutTests`).

## 3. Unit of Work, transactions, and read/write separation

- **No `IUnitOfWork` in reads or permission checks:** `*QueryService` and `*PermissionChecker` classes must never inject `IUnitOfWork` (`ReferenceLayoutTests.QueryServices_DoNotDependOnTheUnitOfWork`).
- **`ExecuteTransactionAsync` signature (`CS1503`):** The 2nd parameter is `IsolationLevel`, so always pass `cancellationToken: cancellationToken` as a named argument.
- **Retry safety:** Always load and stage tracked entities **inside** the `ExecuteTransactionAsync` callback because execution-strategy retries start with a cleared change tracker.
- **Post-commit side effects:** Use transaction-aware `IBackgroundJobManager` for deferred jobs raised inside a transaction; publish SignalR or external notifications only after commit succeeds.

## 4. Auth, permissions, and `ICurrentUser`

- **Anonymous guard:** `ICurrentUser.Id` throws `UnauthorizedException` when unauthenticated — always check `_currentUser.IsAuthenticated` before reading `_currentUser.Id` inside shared read filters (`GetReadFilter()`).
- **Multi-role accounts:** Users can belong to multiple roles (e.g., `User` + `Admin`). Use `roles.ResolvePrimaryRole()` (`AccountRoleExtensions`) instead of `roles.FirstOrDefault()` when populating `UserResponse.Role`.
- **Cross-feature permissions:** Put shared access filters and throwing guards in an injectable `: IFeatureService` permission checker (e.g., `IQuizPermissionChecker`); keep single-feature ownership or state checks inside the feature service.

## 5. Contracts, EF Core LINQ, and raw SQL

- **Contracts purity (`LayerTests.Contracts_HoldDataTypesAndSelections`):** Contracts types hold only data properties/records plus `public static Expression<Func<TEntity, TResponse>> GetSelection()`. No helper methods on public Contract classes.
- **Expression parameter isolation:** Never reuse an inner lambda's `ParameterExpression` when building outer EF expression trees; allocate a fresh `Expression.Parameter(...)` to avoid EF Core parameter-reuse runtime crashes.
- **Query composition:** Default to pure EF Core LINQ on `GetQuery()` with `.AsNoTracking()`, `.AsSplitQuery()` on multi-collection projections, deterministic `.ThenBy(e => e.Id)` ordering before paging, and batched ID lookups (`Contains`). Drop to parameterized raw SQL only inside a repository method with a typed projection and a comment explaining why LINQ was insufficient.

## 6. Formatting and runtime hygiene

- Match `backend/.editorconfig`: explicit constructors with `private readonly _field`, leading-comma wrapping on multiline parameter/argument lists (`resharper_csharp_wrap_before_comma = true`), Allman braces, block-scoped namespaces in production code (file-scoped in tests).
- Always propagate `CancellationToken` end-to-end, use `TimeProvider.GetUtcNow().UtcDateTime` instead of `DateTime.UtcNow`, and map `IFormFile` to `FileUpload` at the API boundary (`ReferenceLayoutTests.Application_DoesNotDependOnIFormFile`).
