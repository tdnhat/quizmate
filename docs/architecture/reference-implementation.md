# Reference implementation: Quiz Reviews

> **Out of date.** `Quiz.Rating` is no longer stored: queries compute it from the reviews, and `QuizReviewChangedDomainEvent`, its handler and `IQuizRepository.LockForUpdateAsync` were removed. The sections on the domain event and the rating lock describe code that no longer exists. [Quiz Leaderboard](../quiz-leaderboard-plan.md) will replace this reference.

Quiz Reviews is the feature that defines the QuizMate backend standard. It is deliberately small but touches every concern a feature can have: an API entry point, writes and reads, validation, business rules, a domain model, persistence, a domain event, concurrency, access control, error handling and tests. When this document and other code disagree, follow this feature.

## What it does

Users rate a quiz from 1 to 5 with an optional comment. A quiz's `Rating`, which quiz lists sort by, is the mean of its review ratings. Before this feature it was always 0 ([ADR 0004](../adr/0004-atomic-answer-and-completion-writes.md) left it "pending a source for user ratings").

| Method and route | Who | Success | Failures |
| --- | --- | --- | --- |
| `GET /api/quizzes/{quizId}/reviews?page=&pageSize=` | Anyone who can read the quiz | 200 `PagingResult<QuizReviewResponse>`, newest first | 400 paging, 404 quiz |
| `GET /api/quizzes/{quizId}/reviews/{reviewId}` | Anyone who can read the quiz | 200 `QuizReviewResponse` | 404 quiz or review |
| `GET /api/quizzes/{quizId}/reviews/summary` | Anyone who can read the quiz | 200 `GetQuizReviewSummaryResponse` | 404 quiz |
| `POST /api/quizzes/{quizId}/reviews` | Signed-in user who completed the quiz and does not own it | 201 `QuizReviewResponse` + `Location` | 400, 401, 403 own quiz or not completed, 404, 409 already reviewed |
| `PUT /api/quizzes/{quizId}/reviews/{reviewId}` | Author | 200 `QuizReviewResponse` | 400, 401, 403, 404 |
| `DELETE /api/quizzes/{quizId}/reviews/{reviewId}` | Author or admin | 204 | 401, 403, 404 |

The review services scope access to public quizzes, private quizzes owned by the caller, and all quizzes for an admin.

## Walkthrough: submit a review

### 1. Transport

[QuizReviewController.Submit](../../backend/QuizMate.Api/Controllers/QuizReviewController.cs) receives the route and body. `[ApiController]` has already validated `SubmitQuizReviewRequest` (`[Range(1, 5)]`, `[MaxLength(1000)]`) and returned 400 with `errors.Rating` or `errors.Comment` if it failed. Class-level `[Authorize]` has returned 401 for anonymous callers. The action builds one command and returns `201 Created` with a `Location` pointing at `GetReview`.

The controller knows nothing about reviews beyond their routes. It injects only the two dispatchers.

### 2. Dispatch

`ICommandDispatcher.SendAsync` resolves `ICommandHandler<SubmitQuizReviewCommand, QuizReviewResponse>`. [SubmitQuizReviewCommandHandler](../../backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommands.cs) forwards the command's fields to `QuizReviewCommandService.SubmitAsync`. Handlers are found by assembly scanning, so the feature registered nothing for them.

### 3. Use case

[QuizReviewCommandService.SubmitAsync](../../backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs) runs the rules in status order:

1. **404.** One query reads the two facts the rules need, the owner and whether the caller completed the quiz, through the quiz visibility filter. A private quiz of another user is indistinguishable from a missing one.
2. **403.** The owner cannot review their own quiz. A caller who has not completed the quiz cannot review it.
3. **409.** A caller who already reviewed the quiz gets a conflict.
4. **Change.** `QuizReview.Submit` creates the entity.
5. **Save.** `Add` stages it. `SaveChangesAsync` commits.
6. **Respond.** The service re-reads the saved review through `QuizReviewResponse.GetSelection()`, the same projection the queries use, so the author's display name and avatar come from SQL.

The caller's ID comes from `ICurrentUser` and the time from `TimeProvider`.

### 4. Domain

[QuizReview.Submit](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.Partial.cs) checks the invariants (rating in range, comment trimmed and within 1,000 characters, a blank comment stored as null) and raises `QuizReviewChangedDomainEvent(quizId)`. The request validation already covers the range and length. The entity checks them again because the entity, not the endpoint, owns them. [QuizReview](../../backend/QuizMate.Domain/Quizzes/Entities/QuizReview.cs) inherits `FullAuditEntity` and `IAggregateRoot`, keeping property declarations separate from behaviour in `QuizReview.Partial.cs`.

### 5. Persistence and the domain event

[UnitOfWorkBase.SaveChangesAsync](../../backend/QuizMate.Infrastructure/Data/UnitOfWorkBase.cs) finds an event on a tracked entity, so it opens a transaction via `CreateExecutionStrategy()`:

```
BEGIN
  INSERT INTO quiz_reviews ...                                   (round 0 save)
  QuizReviewChangedDomainEventHandler:
    SELECT * FROM "Quizzes" WHERE "Id" = @id FOR NO KEY UPDATE   (row lock)
    SELECT avg(rating) FROM quiz_reviews WHERE quiz_id = @id
    quiz.UpdateRating(average)
  UPDATE "Quizzes" SET "Rating" = ...                            (round 1 save)
COMMIT
```

If any statement fails, nothing is committed.

### 6. Errors

| Thrown by | Exception | Response |
| --- | --- | --- |
| Feature service | `new NotFoundException("Quiz not found.")` | 404 ProblemDetails |
| Service | `ForbiddenException("You cannot review your own quiz.")` | 403 |
| Service | `ConflictException("You have already reviewed this quiz.")` | 409 |
| Unit of work, from `ux_quiz_reviews_quiz_id_author_id` | `ConflictException` | 409 |
| Entity | `BadRequestException` | 400 |

`ApiExceptionHandler` maps them. Nothing in the feature catches exceptions.

## Design decisions

### Rating is denormalised and recomputed

Quiz lists sort by `Quiz.Rating`, so it must be a column, not a join. The handler recomputes the average from `quiz_reviews` on every change instead of adjusting the stored value. A recomputation is correct regardless of earlier failures, races or manual data fixes.

### The recalculation is a domain event, not a service call

The review is the cause and the quiz's rating is the effect. The entity announces the change and a separate handler updates the other aggregate. Submit, update and delete all raise the same event, so none of them can forget the recalculation, and the next feature that changes reviews (moderation, for example) inherits it. The event carries only `QuizId`, so it cannot leak a stale entity into the handler.

`Update` raises the event only when the rating changed. A comment edit costs no extra queries.

### Events run inside the transaction

A rating that disagrees with the reviews would be visible in every list. Dispatching in the same transaction makes the review and the rating commit together. The cost is that a handler cannot do outbound I/O, which the [feature guide](feature-development-guide.md#step-9-application-domain-event-handler-if-you-added-an-event) forbids.

### Two concurrency controls

Each control covers a different race.

- **Duplicate submit.** Two requests from one user can both pass `ExistsByAuthorAsync`. The unique index `ux_quiz_reviews_quiz_id_author_id` stops the second insert, and the unit of work maps any `ux_` violation to 409. `Submit_ConcurrentDuplicates_StoresOneReview` sends four parallel requests and expects exactly one 201.
- **Lost rating update.** Two reviewers of one quiz insert at once. Without a lock, each transaction computes the average without the other's uncommitted row, and the later commit overwrites the rating with a value missing one review. `LockForUpdateAsync` serialises the recalculation. The second transaction waits for the first commit, then its new `SELECT avg` (READ COMMITTED takes a fresh snapshot per statement) includes both reviews. `FOR NO KEY UPDATE` is used instead of `FOR UPDATE` because it does not conflict with the `KEY SHARE` lock that the foreign key check of a review insert takes, so the lock never deadlocks with inserts. `Submit_ConcurrentReviewers_QuizRatingIncludesEveryReview` sends five parallel reviews rated 1 to 5 and expects 3.

### Not found for everything below an unreadable quiz

Reviews belong to the quiz. A caller who cannot see the quiz gets 404 for its reviews, its summary, and every review write, exactly as for the quiz itself. A review ID that exists under a different quiz is also 404 (`FindByQuizAsync` scopes by quiz).

### Ownership rules in the service, not attributes

"Author may update" and "author or admin may delete" depend on the review's data, so `[Authorize(Roles = ...)]` cannot express them. The controller only requires a signed-in user. An admin may delete but not edit another user's words. `Update_OtherUser_ReturnsForbidden` covers an admin trying.

### Hard delete

Nothing needs deleted reviews, and the database cascade from `quizzes` already removes reviews with their quiz (`DeleteQuiz_ReviewedQuiz_RemovesItsReviews`). The `Delete` entity method exists so the deletion raises the event that recalculates the rating.

### Summary computed in SQL with a complete distribution

`GetSummaryAsync` groups by rating in SQL, then fills the five buckets in memory, so clients always get ratings 1 to 5 in order, including zeros. The average comes from the same counts, so the summary is internally consistent even if a review is added between statements.

### Location points at a real resource

`POST` returns `CreatedAtAction(nameof(GetReview), ...)`. The `GET {reviewId}` endpoint exists so that `Location` resolves. It is also what a client needs to refresh one review.

### Contract shape

`QuizReviewResponse` is flat and includes the author's display name and avatar URL, which a review list always shows, so clients need no per-review user lookup. `PagingRequest` uses `page` and `pageSize`, consistent with the existing quiz list query string, and caps `pageSize` at 100.

## Shared changes outside the feature folders

| Change | Why | Effect on existing behaviour |
| --- | --- | --- |
| `IEntityBase`, `EntityBase`, `Entity<TKey>`, `AuditEntity`, `FullAuditEntity`, `IAggregateRoot`, `IUnitOfWork`, `IRepository<T>` in `Domain/Common` | Shared base types and persistence-ignorant `IUnitOfWork` contract | All domain entities derive from `EntityBase` / `Entity` / `AuditEntity` / `FullAuditEntity` and expose `virtual` navigations for lazy loading |
| `IDbFactory`, `DbFactory<TContext>`, `UnitOfWorkBase<TContext>`, `AuditSaveChangesInterceptor` in `Infrastructure/Data` | Shared scoped `DbContext` factory, retry-safe `ExecuteTransactionAsync`, interceptor-based audit stamping | `AddPersistence` enables `UseLazyLoadingProxies()` and `EnableRetryOnFailure`; all repositories derive from `Repository<TEntity>(IDbFactory)` |
| `IDomainEventHandler<T>`, `IDomainEventDispatcher` in `Application/Abstractions/Messaging`, handlers registered by scanning | Real domain events | None until an entity raises one |
| `UnitOfWorkBase.SaveChangesAsync` dispatches events in a transaction | Same commit for the change and its reactions | None for saves without events. They take the original path |
| `UnitOfWorkBase` maps `ux_*` unique violations to 409 | Database-backed uniqueness rules | Only indexes named `ux_`, of which `quiz_reviews` has the first |
| `Repository<T>`, `AddRepositories()` | Open-generic repository + scanned registration | Every `IRepository<T>` interface is scanned and registered automatically |
| `ApplyConfigurationsFromAssembly` in `ApplicationDbContext` | One configuration class per entity | Only `QuizReviewConfiguration` exists. Migration `AddQuizReviews` adds only the new table |
| `Quiz.Rating` setter private, `Quiz.UpdateRating` | The rating changes only through recalculation | `Rating` is now non-zero for reviewed quizzes. Nothing else wrote it |
| `IQuizRepository.LockForUpdateAsync` | Serialise the recalculation | New method. Throws unless called in a transaction |
| `QuizReviewQueryService.EnsureQuizIsReadableAsync` | Private guard that returns 404 for an unreadable parent | Reused by the review queries |
| `QueryableExtensions.ToPagingResultAsync`, `PagingRequest` | Shared paging | New types |

## Tests

[QuizReviewTests](../../backend/QuizMate.IntegrationTests/Tests/QuizReviewTests.cs) runs every endpoint against PostgreSQL through the real API, authentication and exception handler. It asserts responses through Contracts types and persisted state through `ApplicationDbContext`.

| Region | Covers |
| --- | --- |
| Happy cases | Submit stores the review, trims the comment, updates `Quiz.Rating` and sets `Location`. Update recalculates. Delete by author and by admin resets the rating. Deleting a quiz removes its reviews. List pages newest first. Get by ID. Summary with reviews and with none |
| Failure cases | 401 anonymous. 403 not completed, own quiz, other user's update (including admin), other user's delete. 404 private quiz, unknown quiz, review under another quiz, unknown review, private quiz list and summary. 409 repeat submit. Four concurrent duplicates store one review. Five concurrent reviewers produce the right average |
| Validation cases | Rating 0 and 6, comment of 1,001 characters, `page=0`, `pageSize=101` |

[ReferenceLayoutTests](../../backend/QuizMate.ArchitectureTests/ReferenceLayoutTests.cs) keeps the next feature in the same shape:

| Test | Rule |
| --- | --- |
| `FeatureFolders_HoldOnlyTheirKindOfMessage` | `Commands/` folders hold commands, `Queries/` folders hold queries |
| `FeatureFolderHandlers_AreNamedAfterTheirMessageAndSitBesideIt` | `<Message>Handler`, same namespace |
| `QueryServices_DoNotDependOnTheUnitOfWork` | Reads never write |
| `Entities_ChangeStateOnlyThroughBehaviourMethods` | No public setters on `EntityBase` subclasses |
| `Entities_SupportLazyLoadingProxies` | Entities unsealed with `protected`/`public` parameterless constructors and `virtual` navigations |
| `DomainEvents_AreRecordsCarryingNoEntities` | Events are records of values |
| `DomainEventHandlers_AreNamedAfterTheirEventInOneFolder` | `<Event>Handler` in `Application/DomainEventHandlers` |
| `RepositoryInterfaces_HaveExactlyOneImplementation` | Scanned registration resolves every repository |
| `UnitOfWork_DoesNotExposeRepositoryProperties` | `IUnitOfWork` stays a pure commit/transaction boundary |

## Not included

- **No frontend client.** The endpoints are ready for one. Adding UI is a separate change.
- **No backfill.** Existing quizzes keep `Rating = 0` until their first review, which matches their current value.
- **No moderation or reporting.** Add them as new commands on the same entity. They inherit the rating recalculation through the event.
