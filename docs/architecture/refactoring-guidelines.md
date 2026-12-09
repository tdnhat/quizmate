# Refactoring guidelines: migrating the legacy features

The [backend refactor plan](../backend-refactor-plan.md) moved QuizMate to layered CQRS (phases 0 to 6). The commits after it (`bcf8c90` to `59fb511`) built the foundation that [Quiz Reviews](reference-implementation.md) uses: base entities, `UnitOfWorkBase` + `IDbFactory`, scanned repositories, entity configurations, feature-service interfaces, cancellation and `TimeProvider`, and response selections. Quiz Sessions still has the flat service and legacy contracts. The rest of the legacy layout is tracked below.

This document is the plan for bringing every legacy feature to the Quiz Reviews standard. Steps 0 and 1, C1 to C4, SQ1, Q2 and Q3 are implemented. The application moves for steps 2 to 5 and Account are in place. The audit below records the original findings and the execution checklist tracks the work remaining on the current branch. Last updated: 2026-12-09.

## Execution checklist

1. **Quiz Images (X7).** Reuse `ImageFileValidator` on thumbnail and question image uploads. Cover valid PNG uploads, non-image contents, and extension mismatch through REST. Keep the existing routes, response and storage location for uploaded images. The validation and regression cases are implemented and await integration verification.
2. **Quiz Sessions (QS4, QS7, QS8).** Move the domain types, contracts and repository to the session area. Split the flat service into host commands and queries, and keep participant commands in their existing feature folder. Move SQL projections to response contracts where applicable, reuse the results reader and aggregate rankings after the SQL read. Keep REST statuses and SignalR messages, including reconnect and subscription behaviour. Read REST success bodies as Contracts types in the existing tests and remove the moved types from the legacy allowlist.
3. **Session rules and constraints (QS1, QS2, QS5, QS6).** Move participant persistence to its own repository and current-question validation to the session. Preserve the different rules of `DELETE /api/quiz-sessions/{id}` and `POST /api/quiz-sessions/{id}/end`. Add the duplicate-answer pre-check and map the corresponding database constraint to the existing conflict message. Review the separate migration for join codes, duplicate participants, and the session-answer foreign key with representative data. Verify concurrent submits, join/rejoin and post-commit notifications.
4. **Account and image adapter errors (A4, X6).** Once session types have moved, move `AppUser` to `Domain/Account/Entities` with its Identity mapping intact. Make user creation and role assignment atomic and cover role-assignment failure. In a separate storage change, return the expected upload validation errors from storage adapters and remove the translation catches in Quiz Images and Profile. Verify the existing avatar replacement and cleanup contract.
5. **Quizzes, categories and saved quizzes.** Review the quiz slug constraint and collision backfill separately from layout changes. Verify concurrent writes. Rename the shared `QuizQueryObject` with its query parameters intact. Reuse the existing unreferenced-image cleanup when deleting quizzes or categories, with coverage for question images and shared references.
6. **Close-out.** Remove the legacy allowlist after the remaining moves, widen architecture checks and refresh the development guide. Keep pagination of result lists (`GET /api/results` and `GET /api/results/user`), duplicate-account status codes and image-delete status codes in the optional coordinated contract release. AI Quiz Generation, Quiz Reviews and the WebSocket connection lifecycle already use the target layout for their operations.

## The standard: what "migrated" means

Quiz Reviews is the source of truth. A feature is migrated when every row holds.

| # | Rule | Quiz Reviews example |
| --- | --- | --- |
| S1 | Domain types live in `Domain/<Area>/{Entities,DomainEvents,Repositories}` | `Domain/Quizzes/Entities/QuizReview.cs` |
| S2 | One command service and one query service per feature, under `Application/<Area>/{Commands,Queries}/<Feature>/`, each behind an `internal` interface extending `IFeatureService`. The query service never injects `IUnitOfWork` | `QuizReviewCommandService`, `QuizReviewQueryService` |
| S3 | Records named `<Verb><Resource>Command` / `Get<Resource><Qualifier>Query`; handler named `<Message>Handler` in the same file and namespace | `SubmitQuizReviewCommandHandler` |
| S4 | The entity owns its invariants (throws `BadRequestException`), is created through a static factory and changed only through behaviour methods. Properties in `<Entity>.cs`, behaviour in `<Entity>.Partial.cs` | `QuizReview.Submit`, `SetContent` |
| S5 | A change that affects another aggregate is an `IDomainEvent` raised by the entity and handled in `Application/DomainEventHandlers`, in the same transaction. No service calls another feature's handler | `QuizReviewChangedDomainEvent` |
| S6 | The feature service applies read access in the query or a private guard. A resource below an unreadable parent is 404 | `QuizReviewQueryService.EnsureQuizIsReadableAsync` |
| S7 | A write runs: one query for the facts the rules need → rules in status order (404, 403, 409) → entity method → one `SaveChangesAsync` → re-read through the response's `GetSelection()` | `QuizReviewCommandService.SubmitAsync` |
| S8 | Uniqueness is a pre-check for the message plus a `ux_` index for the race. Application code catches no exceptions | `ux_quiz_reviews_quiz_id_author_id` |
| S9 | Repositories expose `GetQuery…`, `Find…Async` (tracked, nullable), `Exists…`/`Is…` and single-purpose SQL. They do not orchestrate multi-table changes | `IQuizReviewRepository` |
| S10 | Contracts live in `Contracts/<Feature>/{Requests,Responses}` and are named `<Operation>Request` / `<…>Response` | `SubmitQuizReviewRequest`, `QuizReviewResponse` |
| S11 | Controllers are `sealed`, inject `_commandDispatcher` / `_queryDispatcher`, return typed results and `CreatedAtAction` for creates | `QuizReviewController` |
| S12 | Integration tests read bodies as Contracts types, assert persisted state through `ApplicationDbContext`, and are grouped in `Happy` / `Failure` / `Validation` regions, with a concurrency test for every uniqueness rule | `QuizReviewTests` |

## Rules for every refactoring change

1. **Behaviour first.** Before moving code, make sure integration tests cover the endpoint's success, permission failures, not-found paths and persisted effects. Add the missing ones in a separate commit that passes on the old code.
2. **Move or change, never both.** A pull request either restructures code with identical behaviour or changes behaviour. Every feature below therefore has a *move* PR and, where needed, separate *behaviour* PRs.
3. **One feature per pull request.** Migrate a whole feature (its commands, queries, services, repository, contracts and tests) at once. Never leave half a feature in each style.
4. **Contracts are frozen.** Routes, status codes, JSON shapes, error messages the frontend shows, SignalR method and event names stay as they are unless the change says otherwise and the [React callers](../../frontend/src/api) are updated in the same release. C# class names are not part of the contract: System.Text.Json does not serialise them and the frontend has no generated client, so renaming `CreateQuizRequestDto` to `CreateQuizRequest` is a move.
5. **No schema change without a migration review.** A move PR generates an empty migration. A schema change is its own PR: generate it against a local database, read the diff, and check the target database for data that would violate a new constraint.
6. **Follow the new standard in the files you migrate, nowhere else.**
7. **Keep architecture tests green, and tighten them.** Each migration PR removes its entries from the legacy allowlist (step 0).

## Progress before this plan

| Done | Commit |
| --- | --- |
| `IUnitOfWork` is a pure commit boundary; services inject repositories; repositories scanned | `bcf8c90` |
| All entities derive from `EntityBase`, private setters, lazy-loading proxies | `bcf8c90` |
| Typed options, `IEntityTypeConfiguration` per entity, `Quiz.Tags` comparer | `a82b75f`, `1d5a93d` |
| Split queries, `ILIKE` search, `ux_` mapping to 409, client abort 499 | `92c9283`, `4683d30` |
| Repositories reduced to `GetQuery()` projections | `b25c666` |
| Every feature service behind an interface extending `IFeatureService` | `6e6e86a` |
| `CancellationToken`, `TimeProvider`, `FileUpload`, typed controller results | `3d54d75` |
| Response selections on the Contracts DTOs | `59fb511` |

## Audit: legacy features against the standard

### Coverage matrix

✗ = does not meet the rule, ~ = partly, ✓ = meets it.

| Area / feature | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 | S11 | S12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Categories | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ |
| Saved quizzes | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ |
| Results | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ~ |
| Quizzes | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✗ | ✗ | ~ | ✓ | ~ |
| Quiz sessions + hub | ✗ | ✗ | ✗ | ~ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ~ |
| Account | ✗ | ✓ | ✓ | ~ | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ~ |

### Findings

Each finding names the rule it breaks. *Move* findings are fixed in the feature's move PR with no behaviour change. *Behaviour* findings get their own PR and tests.

#### Cross-cutting

| # | Finding | Where | Kind | Fix |
| --- | --- | --- | --- | --- |
| X1 | ~~Quiz completion is not a domain event (S5).~~ **Done in step 1.** `Result.Submit` returns a `(Result, QuizCompleted)` tuple, `QuizCompleted` does not implement `IDomainEvent`, and `ResultService` calls `QuizCompletedHandler` itself inside `ExecuteTransactionAsync`. The handler is registered by hand | `Domain/Entities/Result.Partial.cs`, `Domain/Events/QuizCompleted.cs`, `Application/Quizzes/QuizCompletedHandler.cs`, `Application/DependencyInjection.cs:18` | Move | Step 1 |
| X2 | Flat folders and one service per feature mixing reads and writes (S1, S2). Service sizes: `QuizSessionService` 345 lines, `AccountService` 211, `QuizService` 209 | `Application/{Account,Categories,QuizSessions,Quizzes,Results,SavedQuizzes}` | Move | Steps 2 to 7 |
| X3 | Legacy handler names without `Command`/`Query` (S3): `GetResultByIdHandler`, `CreateQuizHandler`, `NextQuestionHandler`, … (44 handlers) | `Application/*/*Commands.cs`, `*Queries.cs` | Move | With each feature |
| X4 | Domain types in legacy namespaces (S1): `Domain/Entities`, `Domain/Repositories`, `Domain/Events`; `CategoryListing` enum inside `ICategoryRepository.cs`; `QuizListFilter` under `Repositories`; `QuizDrafts` under `Entities` | `QuizMate.Domain` | Move | With each feature |
| X5 | Contracts in singular, unsplit folders (`Quiz/`, `Category/`, `QuizSession/`, `Result/`, `Answer/`, `Question/`, `ResultAnswer/`) with `*Dto` / `*RequestDto` names (S10). `SessionResponses.cs` holds many types | `QuizMate.Contracts` | Move | With each feature (rule 4: class names are not the contract) |
| X6 | Application code catches and translates exceptions (S8): `QuizService.UploadImageAsync` and `AccountService.UploadAvatarAsync` turn the storage adapter's `ArgumentException` into 400; `QuizSessionService.SubmitAnswerAsync` catches `ConflictException` to rewrite its message | `QuizService.cs:151`, `AccountService.cs:125`, `QuizSessionService.cs:238` | Move | Storage adapters throw `BadRequestException`; session answers get a `HasAnsweredAsync` pre-check with the current message (step 6) |
| X7 | Image handling duplicated and inconsistent. The public-ID parsing `Split('/').Last().Split('.')[0]` is copied in two services; avatars are validated by file signature but quiz thumbnails and question images are not | `QuizService.cs:128`, `AccountService.PublicIdOf`, `AccountService.ValidateAvatarImageAsync` | Move, then behaviour | Move parsing into `IImageStorage` and the signature check into one `ImageFileValidator` (move). Validating quiz images is a behaviour PR |
| X8 | Tests read some bodies as `JsonNode` (S12). Done for categories, saved quizzes, results and quizzes (`TestApi.ShouldHaveStatus<T>`, `GetAsync<T>`); `QuizSessionTests` remains, with `CreateQuizJsonAsync` until step 6. No `Validation` region outside `AuthTests` and `QuizReviewTests` | `QuizMate.IntegrationTests/Tests` | Move | With each feature |
| X9 | Legacy controllers are not `sealed` and name their fields `_commands` / `_queries` (S11) | `Api/Controllers/*` except `QuizReviewController` | Move | With each feature |
| X10 | ~~`ReferenceLayoutTests` only applies to code already in the feature-folder layout, so nothing stops a new legacy-style class~~ **Allowlist done in step 0** | `QuizMate.ArchitectureTests` | Move | `LegacyLayoutTests`; step 8 makes the rules global |
| X11 | ~~Docs still teach the legacy shape: `references/naming.md` says to put `<Feature>Service.cs` beside the commands; `backend-development.md` describes methods that no longer exist (`QuizRepository.DeleteQuizAsync`, `RecordAnswerAsync`, filtering in `ResultRepository`)~~ **Done in step 0** | `skills/quizmate-backend-change/references/naming.md`, `docs/backend-development.md` | Docs | Step 0 |

#### Categories

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| C1 | `Category` checks no invariants (S4). `CreateCategoryRequestDto.Name` has no `[Required]`, so a missing name reaches the database (expected 500 on the not-null column) | Behaviour | `[Required]`/`[MaxLength]` on the requests and a name check in `Category.SetDetails` |
| C2 | `Category.Update` regenerates the slug from the name with no uniqueness check or index, so two categories can share a slug and `GET /slug/{slug}` returns an arbitrary one (S8) | Behaviour + schema | Pre-check (409) and `ux_categories_slug` after checking existing data |
| C3 | Deleting a category that has quizzes is untested. In the EF model the required `Quiz.CategoryId` cascades, so the delete either removes every quiz in the category with its results, or fails with 500 on the `NoAction` foreign keys of saves and sessions | Behaviour | Characterisation test first (step 0). Recommended rule: 409 while the category has quizzes |
| C4 | `Category.QuizCount` is a column nobody writes; `CategoryResponse` computes the count in SQL | Schema | Drop the property and column |

#### Saved quizzes

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| SQ1 | `SavedQuizzes` has no unique index on `(AppUserId, QuizId)`. Two concurrent toggles both see no save and insert two rows (S8) | Behaviour + schema | Check for duplicates, add `ux_saved_quizzes_app_user_id_quiz_id`, add a concurrent-toggle test |
| SQ2 | Area placement. Saved quizzes are a feature of the `Quizzes` area: every save belongs to one quiz and the service applies quiz visibility before returning a save | Move | `Application/Quizzes/{Commands,Queries}/SavedQuizzes` |

#### Results

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| R1 | ~~X1 lives here~~ **Done** | Move | Step 1 |
| R2 | The owner rule in `GetByIdAsync` runs an extra existence query to return 403 instead of 404 for another user's result. This differs from the Quiz Reviews rule, but it is the current contract | Accepted | Keep the check in `ResultQueryService`; keep the 403 and document it as a deliberate exception until step 9 |
| R3 | `GET /api/results` (admin) and `GET /api/results/my-results` are unpaged | Contract | Contract release (step 9) |

#### Quizzes

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| Q1 | One service covers four features: authoring and reads, images, AI generation | Move | Split into `Quizzes`, `QuizImages`, `QuizGeneration` feature folders |
| Q2 | `QuizRepository.RemoveWithDependentsAsync` deletes results, result answers, session answers, saves, participants and sessions by hand because their foreign keys are `NoAction` (S9). Every new child table must remember to add itself here | Schema, then move | Migration to `ON DELETE CASCADE` for the quiz's dependants (PostgreSQL accepts multiple cascade paths), then `Remove(quiz)` like Quiz Reviews (`DeleteQuiz_ReviewedQuiz_RemovesItsReviews`). Thumbnail deletion stays after the commit |
| Q3 | `Quiz`, `Question` and `Answer` check no invariants (S4). Unchecked today: `PassingScore` outside 0–100, `Points` ≤ 0, blank question text, a question without a correct answer. `QuizSessionParticipant.AnswerQuestion` and `Result.Grade` assume they hold | Behaviour | Entity checks plus request annotations, with a validation test per rule. Agree the rules with the frontend form first |
| Q4 | The owner-or-admin rule is a private service method (`EnsureCanChange`) | Move | `Quiz.IsOwnedBy(userId)`, like `QuizReview.IsAuthoredBy` |

#### Quiz sessions and the hub

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| QS1 | Aggregate boundary. `QuizSessionParticipant` and `QuizSessionAnswer` are added through `IQuizSessionRepository.AddParticipant` / `AddAnswer` and loaded by `GetParticipantAsync`, bypassing the root. The check that the answer belongs to the current question lives in the service (`QuizSessionService.cs:225`) | Move | Make `QuizSessionParticipant` an aggregate root with its own repository (it has its own lifecycle: connection, leave, rejoin). Move answer validation into `QuizSession.GetAnswerableQuestion(questionId, answerId)` |
| QS2 | Two host rules for ending. `QuizSession.End` checks the host itself, but the REST end checks it in the service and calls the public `Complete` | Move | One entity method per behaviour (`End` and an idempotent `Close`), both checking the host; `Complete` becomes private |
| QS3 | ~~The session read rule and the results rule are inline in the service (S6)~~ Meets S6 since access checks live in the feature service | — | Keep each rule in the service that uses it when the service splits (QS8) |
| QS4 | Responses built by hand instead of selections (S7): `CreateAsync` assembles `CreateQuizSessionResponse`, `BuildResultsAsync` projects to an anonymous type, `ToLiveQuestion` maps in memory | Move | `GetSelection()` on `CreateQuizSessionResponse`, `LiveQuestionResponse` and the results response; ranking stays in memory after the SQL read |
| QS5 | X6 lives here (catching `ConflictException`) | Move | Pre-check + `ux_` index |
| QS6 | The join code comes from a property initializer and its filtered unique index is not `ux_`-named, so a collision is a 500 instead of a 409 | Schema | Generate the code in `QuizSession.Create`, rename the index to `ux_quiz_sessions_join_code` |
| QS7 | `new NotFoundException("Session not found")` instead of `NotFoundException.For` | Move | One helper; keep the message, the hub tests read it |
| QS8 | 345 lines in one service | Move | Split into `QuizSessions` (create, start, next, end, end live, reads) and `SessionParticipants` (join, leave, submit answer). The hub keeps its methods, events and payloads |

#### Account

| # | Finding | Kind | Fix |
| --- | --- | --- | --- |
| A1 | `UserMappers` maps in memory and `UserResponse` has no selection (S7) | Move | `UserResponse.GetSelection()`; delete `Application/Mappers` |
| A2 | `UnauthorizedAccessException`, a BCL type, is used as a domain exception | Move | `UnauthorizedException` in `Domain/Exceptions`, mapped to 401 |
| A3 | `cancellationToken.ThrowIfCancellationRequested()` in every method because `UserManager` takes no token | Move | Keep it in one place in the service |
| A4 | `AppUser` derives from `IdentityUser<int>`, not `EntityBase` | Accepted | Document as the one exception to S4's base types |
| A5 | A duplicate email or user name returns 400; under S8 it would be 409 | Contract | Contract release (step 9) |

## Migration roadmap

Each step is one or more pull requests, in this order. Steps 0 and 1 unblock the rest. Within a feature, the move PR comes first and its behaviour PRs follow. A feature is done when the checklist at the end of this section holds.

### Step 0. Guardrails and docs (no behaviour change) — **Done**

1. Add `LegacyLayoutTests` with an allowlist, like `LayerTests.NotYetMigrated`: the legacy namespaces (`QuizMate.Domain.Entities`, `.Repositories`, `.Events`, `QuizMate.Application.Mappers`, the six flat `Application` folders) and every type in them. A new type in a legacy namespace fails; a stale entry fails.
2. Add characterisation tests that pass on the current code for C3, named `*_KnownIssue`: `Delete_CategoryWithQuizzes_DeletesItsQuizzes_KnownIssue` and `Delete_CategoryWithSavedQuiz_ReturnsServerError_KnownIssue`. SQ1 gets no characterisation test because the outcome of a race is not deterministic; its behaviour PR adds the concurrency test that fails first.
3. Fix X11: point `naming.md` and `backend-development.md` at the reference layout.

### Step 1. Quiz completion as a domain event (X1, R1) — **Done**

1. `Result.Submit` raises `QuizCompletedDomainEvent(QuizId)` (in `Domain/Results/DomainEvents`) and returns only the `Result`.
2. Move `QuizCompletedHandler` to `Application/DomainEventHandlers/QuizCompletedDomainEventHandler`. Keep its atomic SQL increment of `Completions` ([ADR 0004](../adr/0004-atomic-answer-and-completion-writes.md)).
3. Delete the manual registration, the direct call and `ResultService`'s `ExecuteTransactionAsync`: the unit of work opens the transaction because the entity raised an event.
4. Delete `Domain/Events`.

Done when `ResultTests` pass unchanged and the completion count still updates in the result's transaction.

### Step 2. Categories (smallest, validates the recipe) — **move done**

- ~~Move PR: `Domain/Categories/{Entities,Repositories}` (with `CategoryListing`), `Application/Categories/{Commands,Queries}/Categories`, `Infrastructure/Repositories/Categories`, `Contracts/Categories/{Requests,Responses}`, `Category.Partial.cs`, sealed controller.~~ Done. The EF snapshot still names `QuizMate.Domain.Entities.Category`; the next generated migration updates it with no schema operations.
- ~~Tests PR: `CategoryTests` read bodies as `CategoryResponse`~~ Done. The `Validation` region comes with C1.
- ~~C2~~ Done: `CategoryCommandService` returns 409 when another category has the slug, and `ux_categories_slug` catches the race. Migration `EnforceUniqueSavedQuizzesAndCategorySlugs` first appends the id to any later duplicate slug.
- ~~C3~~ Done, by product decision: deleting a category deletes its quizzes. `CategoryCommandService.DeleteAsync` runs `IQuizRepository.RemoveWithDependentsAsync` for each quiz before removing the category, in one save, so saves and sessions no longer cause a 500. The `KnownIssue` tests became `Delete_CategoryWithQuizzes_DeletesItsQuizzes` and `Delete_CategoryWithReferencedQuizzes_DeletesQuizzesAndTheirReferences`. The deleted quizzes' images stay in image storage until quiz image cleanup can be reused here.
- ~~C1~~ Done: `[Required]`/`[MaxLength]` on the category requests; `Category.Update` trims the name and rejects a blank or too-long name, one without a letter or digit (empty slug) and a too-long description. Tests in the new `Validation cases` region.
- ~~C4~~ Done: `Category.QuizCount` and its column are gone (migration `DropCategoryQuizCount`); `CategoryResponse.QuizCount` is still counted in SQL.
- The C1 and C4 commit was made without running the integration tests (architecture tests pass); run them before merging.

### Step 3. Saved quizzes — **move done**

- ~~Move PR: `Application/Quizzes/{Commands,Queries}/SavedQuizzes`, `Domain/Quizzes/{Entities,Repositories}` for `SavedQuiz`, `Contracts/SavedQuizzes`.~~ Done: `ToggleSavedQuizCommand`, `GetSavedQuizStatusQuery` and `GetSavedQuizzesQuery` return `SavedQuizStatusResponse` and the paged summaries; the controller only forwards.
- ~~Behaviour PR: SQ1 (migration and concurrency test).~~ Done: `ux_saved_quizzes_app_user_id_quiz_id` (it replaces the `AppUserId` index); the migration first deletes repeated saves, keeping the oldest. The loser of two concurrent toggles gets 409; `Toggle_ConcurrentFirstSaves_StoreOneSave` checks that at most one save is stored.

### Step 4. Results — **move done**

- ~~Move PR: `Domain/Results`, `Application/Results/{Commands,Queries}/Results` (keeping R2's 403), `Contracts/Results`, typed tests.~~ Done: `ResultCommandService` grades and re-reads through `ResultResponse.GetSelection()`; `ResultQueryService` keeps the 403 for another user's result. `CreateResultRequestDto` is now `SubmitResultRequest` and `ResultAnswerDto` is `ResultAnswerResponse` (same JSON). `ResultTests` read `ResultResponse`.

### Step 5. Quizzes — **moves done**

- ~~Move PR 1: `Quiz`, `Question`, `Answer`, `QuizDrafts`, `QuizListFilter` to `Domain/Quizzes`; the image parsing and validator of X7 into shared code.~~ Done: only namespaces changed. X7's public-ID parsing moved into `IImageStorage.GetPublicId`; the shared `ImageFileValidator` waits for step 7 (Account), its only current user.
- ~~Move PR 2: the `Quizzes`, `QuizImages` and `QuizGeneration` feature folders (Q1), `Quiz.IsOwnedBy` (Q4), `Contracts/Quizzes`, `Contracts/QuizImages`, `Contracts/QuizGeneration`, typed tests.~~ Done: `QuizCommandService` / `QuizQueryService`, `QuizImageCommandService` and `QuizGenerationCommandService`, `Quiz.IsOwnedBy`. Request contracts drop the `Dto` suffix (`CreateQuizRequest`, `GenerateQuizRequest`), `QuestionDto` / `AnswerDto` became `QuestionResponse` / `AnswerResponse`; JSON is unchanged. `QuizQueryObject` keeps its name for now (S10 ~). `QuizTests` and `SavedQuizTests` read Contracts types; three quiz tests still read `JsonNode` on purpose, to check the JSON itself (PascalCase input, no ids in an AI draft, no solutions in a take-quiz payload).
- ~~Q2~~ Done: results, saves and live sessions cascade from the quiz, and result answers from their result (migration `CascadeQuizDependents`). `QuizCommandService.DeleteAsync` and `CategoryCommandService.DeleteAsync` just remove the aggregate; `RemoveWithDependentsAsync` is gone. The question and answer keys of result answers and session answers stay `NoAction`, so editing a quiz never drops graded answers; PostgreSQL checks them after the whole cascade of a quiz delete.
- ~~Q3~~ Done, rules decided on the backend as a looser set than the frontend form (`quizFormSchema.ts`), so the form never trips them: a title of 1 to 200 characters, a passing score from 0 to 100, and per question non-blank text, at least 1 point, at least 2 answers with non-blank text and at least one correct answer. `Quiz.Update` and `Question.Update` check them; the requests carry matching annotations except "a correct answer". Not enforced: question type, difficulty values, time limit.
- Q2 and Q3 were committed without a build or test run; run the integration tests before merging.
- Quiz image validation (X7): both upload routes use the shared signature check. Integration verification remains open.

### Step 6. Quiz sessions and the hub

The largest step. Run the hub tests against the [SignalR client](../../frontend/src/services/signalr/hubs/quizSessionHub.ts) contract after each PR.

- Move PR 1: `Domain/QuizSessions`, the `QuizSessions` and `SessionParticipants` feature folders (QS8), `Contracts/QuizSessions` with one file per response, QS7.
- Move PR 2: aggregate boundary and entity rules (QS1, QS2), selections (QS4), the answer pre-check (QS5). The hub's messages stay identical.
- Behaviour PR: QS6 (migration).

### Step 7. Account — **move done**

- ~~Move PR: `Application/Account/{Commands,Queries}/{Auth,Profile}`: `Auth` holds register and login, `Profile` holds the current user, profile, password and avatar. A1, A2, A3; `Contracts/Account/{Requests,Responses}`.~~ Done: `AuthCommandService`, `ProfileCommandService` and `ProfileQueryService`. A1: `UserResponse.GetSelection(token, role)` re-reads the saved user, and `Application/Mappers` is gone. A2: `UnauthorizedException` replaces `UnauthorizedAccessException` (API, hub and `ClaimsExtensions`). A3: the token check sits in the one helper that calls `UserManager` first. The avatar signature check is `Application/Common/ImageFileValidator` (X7). Request contracts drop the `Dto` suffix; JSON is unchanged.
- Still open: `AppUser` stays in `Domain/Entities` (S1 ✗) until step 6 has moved the session entities, so the two moves do not collide; then it goes to `Domain/Account/Entities`.

### Step 8. Close-out

- Empty the `LegacyLayoutTests` allowlist and delete the test; make the `ReferenceLayoutTests` rules apply to every type, not only those already in feature folders.
- Delete the empty legacy folders. Remove the "legacy entities stay" notes from [project structure](project-structure.md) and `backend/AGENTS.md`. Record the result in the [refactor plan](../backend-refactor-plan.md).

### Step 9. Contract release (optional, with the frontend)

Breaking changes collected along the way, shipped together with the React changes: paged result lists (R3), 409 for duplicate account data (A5), 204 instead of an empty 200 from the image delete endpoints.

### Done checklist per feature

- [ ] Every rule S1 to S12 holds; the feature's row in the matrix is all ✓.
- [ ] Its allowlist entries are gone from `LegacyLayoutTests`.
- [ ] The move PR's migration is empty and no integration assertion changed in it.
- [ ] Behaviour PRs have a failing test before the fix, and `*_KnownIssue` tests are renamed with the fix.
- [ ] React callers checked when a status code or message changes.

## Decisions to confirm

| Decision | Recommendation |
| --- | --- |
| Area of saved quizzes | `Quizzes` (SQ2) |
| Deleting a category with quizzes | Deletes the quizzes with their results, saves, reviews and sessions (C3) |
| `QuizSessionParticipant` as its own aggregate | Yes (QS1): answering and joining touch one participant, so loading the whole session's participants would cost a query per answer |
| Result of another user | Keep 403 (R2) until step 9 |
| Rename Contracts classes in move PRs | Yes (rule 4) |
| Where access rules live | **Decided:** in the feature service that uses them, as a private filter or guard; no shared `<Area>Access` helpers (commit `092ae46`) |

## Signs that a change is going wrong

- A migrated service still injects `IUnitOfWork` only to reach a repository, or a query service injects it at all.
- A migration generated during a move PR is not empty.
- An integration assertion was edited in a move commit.
- A service calls another feature's handler instead of the entity raising an event.
- A `try`/`catch` appears in `QuizMate.Application`.
- A new helper, base class or interface has only one user.
- A feature exists in both the flat and the folder layout.
