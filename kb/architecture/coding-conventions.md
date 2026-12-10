---
kind: architecture
title: Coding conventions
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/layering, architecture/cqrs, architecture/domain-model, architecture/persistence]
---

## Naming across layers

| Kind | Pattern | Example |
|---|---|---|
| Command / Query | `<Verb><Resource>Command`, `Get<Resource>[s][<Qualifier>]Query` | `SubmitQuizReviewCommand`, `GetQuizReviewsQuery` |
| Handler | `<Message>Handler` (same file/namespace as message) | `SubmitQuizReviewCommandHandler` |
| Feature service | `I<Feature>CommandService`, `I<Feature>QueryService` (`internal : IFeatureService`) | `QuizReviewCommandService`, `QuizReviewQueryService` |
| Contracts DTOs | `<Verb><Resource>Request`, `<Resource>Response` / `<Operation>Response` | `SubmitQuizReviewRequest`, `QuizReviewResponse` |
| Entity & events | Singular noun; `<Entity><PastTenseFact>DomainEvent` | `QuizReview`, `ResultSubmittedDomainEvent` |
| Repository & config | `I<Entity>Repository`, `<Entity>Repository`, `<Entity>Configuration` | `IQuizReviewRepository`, `QuizReviewConfiguration` |
| Projections | `public static Expression<Func<TEntity, TResponse>> GetSelection()` | `QuizReviewResponse.GetSelection()` |

Avoid `Dto`, `Model`, `Info`, `Data`, `Manager`, or `Helper` suffixes in new type names. Name IDs by role (`quizId`, `reviewId`, `authorId`); never use single-letter lambda parameters like `x` or `q` in production code (`review => review.QuizId == quizId`).

## C# formatting and visibility

Follow `backend/.editorconfig`: 4-space indentation, Allman braces, leading-comma wrapping on multiline parameter/argument lists, block-scoped namespaces in production code (file-scoped in tests), explicit constructors with `private readonly _camelCase` fields (passing base-only args directly to `base(...)`).

- Mark non-entity concrete classes `sealed` and handlers/services `internal`.
- Keep entities unsealed with `protected` parameterless constructors, `private` setters, and `virtual` navigations (`protected set`).
- Use `TimeProvider.GetUtcNow().UtcDateTime` instead of `DateTime.UtcNow`.
- Propagate `CancellationToken cancellationToken` as the last parameter on async Application/Infrastructure methods (never on entities).
- Avoid `#region` in production code; integration tests use `Happy cases`, `Failure cases`, and `Validation cases`.

## Database naming and enums

New tables/columns use snake_case (`quiz_reviews`, `author_id`): `pk_<table>`, `fk_<table>_<ref>_<col>`, `ux_<table>_<cols>` (mapped to `409 Conflict`), `ix_<table>_<cols>`, and `ck_<table>_<col>`. Legacy PascalCase tables keep their existing names.

- Put enums in `backend/QuizMate.Domain/Enums/<Area>Enums.cs` and cross-feature constants in `backend/QuizMate.Domain/Constants/`. Keep entity limits as `const` on the entity.
- Store enums as strings via `.HasConversion<string>()` with `EnumCheckConstraint.In<T>(...)`. Keep Contracts DTO enum fields as `string`, parsed via `Enum.TryParse` in Application. Only add `[StringValue]` or numeric values when required by an existing wire contract (`WebSocketEnum`).

## Read next

- [Layering](layering.md)
- [Entity and repository pattern](../patterns/entity-and-repository.md)
- [Integration test pattern](../patterns/integration-test.md)
