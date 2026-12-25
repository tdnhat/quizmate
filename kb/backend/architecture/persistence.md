---
kind: architecture
title: Persistence and caching
status: as-built
owner: backend team
updated: 2026-12-21
related: [backend/architecture/domain-model, backend/architecture/jobs-and-realtime, backend/patterns/transaction-boundary, backend/patterns/ef-migration]
---

## DbContext, repositories, and Unit of Work

`ApplicationDbContext` (`backend/QuizMate.Infrastructure/Data/ApplicationDbContext.cs`) derives directly from `IdentityDbContext<AppUser, IdentityRole<int>, int>` and applies all `IEntityTypeConfiguration<T>` classes from `QuizMate.Infrastructure`. It configures `UseLazyLoadingProxies()`, `EnableRetryOnFailure(3, 5s)`, PostgreSQL `ILIKE` case-insensitive translation (`CaseInsensitiveSqlTranslatingExpressionVisitorFactory`), and pins `DateTime`/`DateTime?` properties to `timestamp with time zone`.

Use UTC `DateTime` values for these columns. Keep Npgsql's default UTC reads in both runtime and design-time configuration. Legacy timestamp mode materializes local wall time, which skews comparisons with `TimeProvider.GetUtcNow()` on non-UTC hosts. Regression cases include live answer deadlines and expired family invitations.

- **Single scoped context via `IDbFactory`:** `DbFactory<ApplicationDbContext>` is registered once per scope and shared by `UnitOfWorkBase<ApplicationDbContext>` and every `Repository<TEntity>`.
- **Repositories:** `IRepository<TEntity>` (`backend/QuizMate.Domain/Common/IRepository.cs`) exposes composable `GetQuery()` / `GetQuery(predicate)`, async helpers (`GetAsync`, `GetWithIncludeAsync`, `AnyAsync`, `LoadReferenceAsync`, `LoadCollectionAsync`, `QueryCollection`), and synchronous `Add` / `Update` / `Remove` staging (never saving). Specialized repositories are auto-registered by `AddRepositories()`.
- **No repository locator on `IUnitOfWork`:** `IUnitOfWork` exposes only `SaveChangesAsync`, `ExecuteTransactionAsync`, and generic `Repository<TEntity>()` fallback.

## Transactions and unique constraints

- **Automatic domain-event transaction:** `UnitOfWorkBase.SaveChangesAsync` detects pending `IDomainEvent` items, snapshots tracked entities, opens a retry-safe transaction, saves, dispatches events (up to `MaxDomainEventRounds = 5`), and commits.
- **Explicit multi-save transactions:** Use `unitOfWork.ExecuteTransactionAsync(async ct => ..., cancellationToken: cancellationToken)` whenever a use case needs multiple `SaveChangesAsync` calls or `ExecuteUpdateAsync`. Load tracked entities inside the delegate because retries clear the change tracker. Never call `DbContext.Database.BeginTransactionAsync` directly (incompatible with `EnableRetryOnFailure`).
- **`ux_` conflict mapping:** `UnitOfWorkBase` catches PostgreSQL `23505` unique violations on constraints starting with `ux_` and throws `ConflictException` (409).

For concurrent writes such as host controls racing session cleanup, map PostgreSQL's existing `xmin` with `entity.Property<uint>("xmin").IsRowVersion()`. A lost update raises `DbUpdateConcurrencyException` (HTTP 409). Do not add a physical column.

## LINQ vs raw SQL

Default to pure EF Core LINQ on `GetQuery()`, applying `.AsNoTracking()` on reads, `.AsSplitQuery()` on multi-collection projections, and deterministic `.ThenBy(e => e.Id)` ordering before paging. Move verbose or repeated LINQ predicates, `.Include(...)` chains, and aggregations into `I<Entity>Repository` as `IQueryable<TEntity>` or `Task<...>` methods (never returning Contracts DTOs from Domain) so Application services stay concise. Drop to parameterized `FromSql` raw SQL only inside a repository method when LINQ cannot express or optimize the query (e.g., PostgreSQL `DISTINCT ON` in `ResultRepository`), and comment why.

## Delete behaviour and migrations

QuizMate uses hard deletes with explicit FK delete behaviours (no global soft-delete or tenant query filters). History-preserving FKs from `ResultAnswer` and `QuizSessionAnswer` to `Question`/`Answer` use `DeleteBehavior.NoAction` with deferred constraints so cascading a quiz does not drop graded records while deleting referenced questions raises `409 Conflict` via `UnitOfWorkBase`. Migrations live in `backend/QuizMate.Infrastructure/Migrations/` and run at startup via `InitializeInfrastructureAsync()`.

## Redis caching and locks

`backend/QuizMate.Infrastructure/Caching/` configures one shared `IConnectionMultiplexer`, `IDistributedCache`, and `IDistributedCacheRepository`. Keys are built via `CacheKeys` from `CacheConst.RedisCacheKeys`. `RedisLeaderboardStore` uses sorted sets (`ZADD GT CH`), `SET NX` rebuild locks, and atomic `tempKey` + `RENAME` swaps; PostgreSQL remains the source of truth.

Use colon-separated, kebab-case segments in key templates. For direct `IDatabase` access, [CacheKeys](../../../backend/QuizMate.Infrastructure/Caching/CacheKeys.cs) fills `{0}` with the Redis instance prefix. Omit that placeholder for `IDistributedCacheRepository`, which applies the prefix itself.

## Read next

- [Transaction boundary pattern](../patterns/transaction-boundary.md)
- [EF migration pattern](../patterns/ef-migration.md)
- [Pagination pattern](../patterns/pagination.md)
