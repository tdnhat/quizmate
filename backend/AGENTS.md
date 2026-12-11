# QuizMate backend rules

Start with [the backend digest](../kb/digest.md) and query the knowledge base with `python3 tools/kb.py search|show|resolve|area|exemplar` ([KB rules](../kb/README.md)). New features follow [architecture overview](../kb/architecture/overview.md), [layering](../kb/architecture/layering.md), [domain model](../kb/architecture/domain-model.md), [persistence](../kb/architecture/persistence.md), [coding conventions](../kb/architecture/coding-conventions.md), and the pattern cards in `kb/patterns/`. Read the [backend development guide](../docs/backend-development.md) for existing examples and [architecture decisions](../kb/architecture/decisions.md) for ADR/refactor history.

## Structure & style

- Target `net8.0`. Split each feature into `<Area>/Commands/<Feature>/` and `<Area>/Queries/<Feature>/`, keeping records + handlers in one file and one service per side.
- Register feature and shared application services automatically via an `internal` interface extending `IFeatureService` (exactly one per implementation; scoped lifetime via `AddApplication()`).
- Follow [.editorconfig](.editorconfig): explicit constructors with `private readonly _field` fields (pass base-only dependencies directly to `base(...)`), repository fields named `I<Name>Repository _<name>Repo;` (constructor param `<name>Repo`), injected service fields named `I<Name> _<name>;` (constructor param `<name>`, keeping the full descriptive name and verb suffix — never `_service`, `_quizPermissions`, `_connections`, `_jobs`), leading-comma wrapping on multiline parameter/argument lists, Allman braces, block-scoped namespaces in production code (file-scoped in tests), `sealed` on non-entity concrete classes, and `internal` on services and handlers.
- Keep comments minimal: omit redundant `///` XML docs and trivial `//` comments that restate the code; keep only concise `//` "why" comments for non-obvious invariants, concurrency/locking, EF translation, or raw SQL rationale.

## Shared services & permissions

- Extract a shared service only when 2+ callers share the same responsibility and contract; name it `<Resource><VerbSuffix>` using familiar suffixes (`Provider`, `Enricher`, `Remover`, `Executor`, `Handler`, `Checker`, `Cloner`, `Manager`, `Cleaner` — e.g., `I<Resource>PermissionChecker`, `I<Resource>Provider`, `I<Resource>Manager`). Avoid inventing new rare verb suffixes.
- Place area-specific shared services at the area root (`Application/<Area>/`); keep `Application/Common/` strictly for domain-agnostic primitives (paging, validation, enum parsing) and `Application/Abstractions/` for cross-cutting transport/runtime contracts.
- Keep authorization at the entry point and enforce resource access in Application using `ICurrentUser`. Put cross-feature permission rules in an injectable `IFeatureService` permission checker (no `static` helpers, no `IUnitOfWork`) exposing SQL-composable filters, boolean checks, and standard throwing guards. Keep single-feature ownership/eligibility rules in their feature service.

## Data access: LINQ vs raw SQL

- Default to pure EF Core LINQ on composable repository queries (`GetQuery()`), applying access filters, sorting (with a deterministic tie-breaker), aggregation, and paging in SQL before materialising. Encapsulate verbose or repeated LINQ predicates, joins, and `.Include(...)` chains inside `I<Entity>Repository` as `IQueryable<TEntity>` or `Task<...>` methods so Application services stay concise and readable.
- Define reusable EF-translatable projections as `GetSelection()` on Contracts response DTOs; apply `.AsNoTracking()` on reads and `.AsSplitQuery()` on multi-collection queries/projections. Batch lookups by ID set to avoid N+1 queries.
- Use raw SQL only inside a repository method when LINQ cannot express or efficiently execute the query (e.g., database-specific operators, window functions/`DISTINCT ON`, recursive CTEs, or verified hot-path/bulk set operations). Always parameterize inputs, map into a small typed projection, and comment why LINQ was insufficient.

## Domain, persistence & async side effects

- Keep domain entities unsealed with `protected` parameterless constructors, `private` setters, and `virtual` navigations (`protected set`) for EF lazy-loading proxies. Split rich aggregates into `<Entity>.cs` and `<Entity>.Partial.cs`; configure schema in per-entity `IEntityTypeConfiguration<T>` (`ux_` unique indexes for business conflicts).
- Inject repositories directly; use `IUnitOfWork` strictly as the commit and retry-safe transaction boundary (`ExecuteTransactionAsync`). Query services and permission checkers never inject `IUnitOfWork`.
- Keep one persistence owner per command. Emit cross-transaction side effects via lightweight `IDomainEvent` records (IDs only) handled in `DomainEventHandlers/`, enqueueing jobs through transaction-aware `IBackgroundJobManager`. Send realtime or external notifications only after commit succeeds.
- Keep the relational database as the source of truth; treat caches (Redis) as rebuildable with lock-protected lazy rebuilds and atomic swaps. Keep background jobs idempotent: swallow non-fatal transport push failures and let transient storage errors retry.

## Contracts, enums & runtime hygiene

- Use the [API endpoints skill](../skills/quizmate-api-endpoints/SKILL.md) for HTTP endpoint design, naming and route migrations.
- Suffix API DTOs with `Request` / `Response` (including list/paged items); return typed `Task<T>` / `ActionResult<T>` from controllers.
- Put enums in `QuizMate.Domain/Enums/<Area>Enums.cs` (stored as strings with check constraints; Contracts responses expose them as `string`, and request fields are either `string` with `[EnumValue]` or the enum type with `[EnumDataType]`, so unknown values return `400`) and cross-feature/layer constants in `QuizMate.Domain/Constants/`. Keep entity limits as `const` on the entity and single-class constants `private`.
- Propagate `CancellationToken` end-to-end; use `TimeProvider` instead of `DateTime.UtcNow`; convert `IFormFile` to `FileUpload` at the API boundary.

## Tests & migrations

- Preserve existing integration assertions during structural changes; update `*_KnownIssue` / `*_KnownGap` tests only when resolving the underlying issue.
- Add migrations to the existing EF history and verify the target database and startup/CI migration bundle path before applying.
