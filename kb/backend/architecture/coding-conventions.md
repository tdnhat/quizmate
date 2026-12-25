---
kind: architecture
title: Coding conventions
status: as-built
owner: backend team
updated: 2026-12-21
related: [backend/architecture/layering, backend/architecture/cqrs, backend/architecture/domain-model, backend/architecture/persistence]
---

## Naming across layers

| Kind | Pattern | Example |
|---|---|---|
| Command / Query | `<Verb><Resource>Command`, `Get<Resource>[s][<Qualifier>]Query` | `SubmitQuizReviewCommand`, `GetQuizReviewsQuery` |
| Handler | `<Message>Handler` (same file/namespace as message) | `SubmitQuizReviewCommandHandler` |
| Feature service | `I<Feature>CommandService`, `I<Feature>QueryService` (`internal : IFeatureService`) | `QuizReviewCommandService`, `QuizReviewQueryService` |
| Contracts DTOs | `<Verb><Resource>Request`, `<Resource>Response` / `<Operation>Response` | `SubmitQuizReviewRequest`, `QuizReviewResponse` |
| Entity & events | Singular noun; `<Entity><PastTenseFact>DomainEvent` | `QuizReview`, `ResultSubmittedDomainEvent` |
| Repository & config | `I<Entity>Repository` (`_<name>Repo`), `<Entity>Repository`, `<Entity>Configuration` | `IQuizReviewRepository _quizReviewRepo` |
| Shared service | `<Resource><VerbSuffix>` (`Provider`, `Enricher`, `Remover`, `Executor`, `Handler`, `Checker`, `Cloner`, `Manager`, `Cleaner`) | `IQuizPermissionChecker`, `IQuizPublishExecutor`, `IAccountUserProvider` |
| Projections | `public static Expression<Func<TEntity, TResponse>> GetSelection()` | `QuizReviewResponse.GetSelection()` |

Avoid `Dto`, `Model`, `Info`, `Data`, `Helper`, or `Util` suffixes in new type names, and avoid inventing new rare verb suffixes for shared services. Name repository fields `I<Name>Repository _<name>Repo;` (constructor param `<name>Repo`), and name injected service fields `I<Name> _<name>;` (constructor param `<name>`) keeping the full descriptive name and verb suffix (e.g., `IQuizPermissionChecker _quizPermissionChecker`, `IQuizCommandService _quizCommandService`; never `_service`, `_quizPermissions`, `_connections`, `_jobs`). Name IDs by role (`quizId`, `reviewId`, `authorId`); never use single-letter lambda parameters like `x` or `q` in production code (`review => review.QuizId == quizId`).

## C# formatting and visibility

Follow `backend/.editorconfig`: 4-space indentation, Allman braces, leading-comma wrapping on multiline parameter/argument lists, block-scoped namespaces in production code (file-scoped in tests), explicit constructors with `private readonly _camelCase` fields (passing base-only args directly to `base(...)`).

- Mark non-entity concrete classes `sealed` and handlers/services `internal`.
- Keep entities unsealed with `protected` parameterless constructors, `private` setters, and `virtual` navigations (`protected set`).
- Use `TimeProvider.GetUtcNow().UtcDateTime` instead of `DateTime.UtcNow`.
- Propagate `CancellationToken cancellationToken` as the last parameter on async Application/Infrastructure methods (never on entities).
- Avoid `#region` in production code; integration tests use `Happy cases`, `Failure cases`, and `Validation cases`.
- Omit redundant `///` XML doc comments and trivial `//` comments that restate the symbol or next line; keep only concise `//` "why" comments for non-obvious invariants, concurrency/locking, EF translation, or raw SQL rationale.
- Move verbose or repeated LINQ filters, `.Include(...)` chains, and aggregations into `I<Entity>Repository` (`IQueryable<TEntity>` or `Task<...>`) so services stay readable.

## Database naming and enums

New tables/columns use snake_case (`quiz_reviews`, `author_id`): `pk_<table>`, `fk_<table>_<ref>_<col>`, `ux_<table>_<cols>` (mapped to `409 Conflict`), `ix_<table>_<cols>`, and `ck_<table>_<col>`. Legacy PascalCase tables keep their existing names.

- Put enums in `backend/QuizMate.Domain/Enums/<Area>Enums.cs` and cross-feature constants in `backend/QuizMate.Domain/Constants/`. Keep entity limits as `const` on the entity and class-local constants private.
- Store enums as strings via `.HasConversion<string>()` with `EnumCheckConstraint.In<T>(...)`. Expose enums as `string` in Contracts responses. Request fields are either `string` validated with `[EnumValue(typeof(T), ...)]` (parsed via `Enum.TryParse` in Application) or the enum type validated with `[EnumDataType(typeof(T))]`; both return `400` for unknown values. Only add `[StringValue]` or numeric values when required by an existing wire contract (`WebSocketEnum`).

## Read next

- [Layering](layering.md)
- [Entity and repository pattern](../patterns/entity-and-repository.md)
- [Integration test pattern](../patterns/integration-test.md)
