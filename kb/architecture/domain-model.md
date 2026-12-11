---
kind: architecture
title: Domain model and Pragmatic DDD
status: as-built
owner: backend team
updated: 2026-12-10
related: [architecture/persistence, architecture/jobs-and-realtime, patterns/entity-and-repository, patterns/domain-event]
---

## Base types

Located in `backend/QuizMate.Domain/Common/`:

- `IEntityBase` / `EntityBase`: holds `_domainEvents`, `[NotMapped] [JsonIgnore] DomainEvents`, and `protected AddDomainEvent` / `RemoveDomainEvent`.
- `Entity<TKey>` / `Entity`: adds `public virtual TKey Id { get; protected set; }` (`Entity` defaults `TKey` to `int` for PostgreSQL identity keys).
- `IAggregateRoot`: marker interface for aggregate roots (`Curriculum`, `Quiz`, `QuestionBankItem`, `Classroom`, `Assignment`, `QuizSession`, `Result`, `StudentTopicMastery`, `MistakeEntry`, …).
- `AuditEntity` / `FullAuditEntity`: adds `CreatedAt` (and `UpdatedAt` on `FullAuditEntity`) with `protected set` and `SetCreatedAt` / `SetUpdatedAt`.
- **Identity exception:** `AppUser` (`backend/QuizMate.Domain/Account/Entities/AppUser.cs`) derives from `IdentityUser<int>` rather than `EntityBase`, so `ReferenceLayoutTests.Entities_SupportLazyLoadingProxies` includes it explicitly.

## Encapsulation and partial classes

- **No public setters:** Every domain property on `EntityBase` subclasses has a `private` setter (or `protected` on base audit and navigation properties), enforced by `ReferenceLayoutTests.Entities_ChangeStateOnlyThroughBehaviourMethods`.
- **Factories and behaviour:** Entities are created via static factory methods (`QuizReview.Submit`, `Quiz.Create`, `Result.Submit`) and mutated through business-named methods that check invariants and throw `BadRequestException` (or `ConflictException` / `ForbiddenException`).
- **Partial split:** Rich aggregates split schema/properties (`<Entity>.cs`) from behaviour/factories (`<Entity>.Partial.cs`), as in `QuizReview` and `Quiz`. Small entities (`Question`, `Answer`, `SavedQuiz`, `QuizSessionAnswer`, `ResultAnswer`) stay single-file.
- **No clock calls in Domain:** Domain methods accept `DateTime` arguments (sourced from `TimeProvider` in Application). `AuditSaveChangesInterceptor` stamps `CreatedAt` (when default) and `UpdatedAt` on save.

## Lazy-loading proxies

`ApplicationDbContext` enables `UseLazyLoadingProxies()`. Enforced by `ReferenceLayoutTests.Entities_SupportLazyLoadingProxies`:

1. Entities must be **unsealed**.
2. Entities must have a `public` or `protected` parameterless constructor.
3. All navigation properties (reference and collection) must be `virtual` with `protected set`.

Lazy loading is a fallback for single tracked entities inside an active scope; never use it in loops or return entities from controllers (which triggers serialization-time queries and circular reference errors).

## Pragmatic DDD boundaries

- **Reads bypass aggregate roots freely:** Query services query child tables directly via `GetQuery()`, `.AsNoTracking()`, `GroupBy`, and `DTO.GetSelection()`.
- **Writes protect invariants:** Mutations spanning an aggregate and its children (`Quiz.ReplaceQuestions`, `Result.Submit`, `QuizSession.AdvanceQuestion`) load the required graph and mutate through the aggregate root inside `IUnitOfWork`.
- **Domain events:** `IDomainEvent` records carry IDs only (never entities, enforced by `ReferenceLayoutTests.DomainEvents_AreRecordsCarryingNoEntities`) and are handled in `backend/QuizMate.Application/DomainEventHandlers/` within the saving transaction.

## Question type strategies

Rules that differ by `QuestionType` are one class per type, never a `switch` on the type:

| Strategy | Interface | Registry | Coverage |
|---|---|---|---|
| Draft validation | `IQuestionValidator` (`QuizMate.Domain/Quizzes/Validation/`) | `QuestionValidatorFactory` | every type |
| Grading | `IQuestionGrader` (`QuizMate.Domain/Results/Grading/`) | `QuestionGraderFactory` | every type |
| Take preparation | `ITakeQuizQuestionPreparer` (`QuizMate.Application/Quizzes/Preparation/`) | `TakeQuizQuestionPreparerFactory` | optional |

- Strategies are `internal sealed`, stateless, and declare `SupportedTypes` (one class may serve several types, as `SingleChoiceQuestionGrader` does for `TrueFalse`).
- Registries are static classes holding a hand-written list; they throw at type initialisation if two strategies claim one type. They are not registered in DI, so a strategy must not take dependencies.
- Adding a question type: add a validator and a grader, and a preparer only if the take read must change. `QuestionTypeStrategyTests` fails when a type has no validator or grader, or when a strategy class is missing from its registry.

## Read next

- [Persistence](persistence.md)
- [Entity and repository pattern](../patterns/entity-and-repository.md)
- [Domain event pattern](../patterns/domain-event.md)
