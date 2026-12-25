---
kind: area
area: quizzes
route_prefix: api/quizzes
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs
owner: backend team
status: current
updated: 2026-12-22
---

## Visibility

New create requests default to private. Existing drafts retain visibility. Saving visibility affects the published listing immediately, independently of content revisions.

## Vietnam defaults

Public browse and subject lists use the published subject’s VN-MOET curriculum before paging. Direct reads, saved quizzes, authoring and admin queries keep their access rules. Quiz summaries expose gradeName from the subject.

## Owns

`QuizController` owns authoring, publishing and images. `QuizReviewController` and `SavedQuizController` own reviews and saves. AI question generation moved to [AI chat](ai-chat.md) (`StudioCopilot` preview and apply).

## Layout and features

- **Domain (`backend/QuizMate.Domain/Quizzes/`):** `Quiz` (+ `Quiz.Partial.cs`), `Question` (+ `Question.Partial.cs`), `Answer`, `QuizPublishTracking` (+ `QuizPublishTracking.Partial.cs`), `QuizReview` (+ `QuizReview.Partial.cs`), `SavedQuiz`, `QuizDetails`, `QuestionDraft`, `AnswerDraft`, `QuizPublishError`, and repositories (`IQuizRepository`, `IQuizPublishTrackingRepository`, `IQuizReviewRepository`, `ISavedQuizRepository`).
- **Application (`backend/QuizMate.Application/Quizzes/`):** The `Quizzes` feature handles draft authoring; `QuizDraftMapper` maps every `IQuizContentRequest`. `Commands/QuizLifecycle` handles archive, reactivate and visibility. `Commands/QuizPublishing` validates drafts and starts tracked publishes, and `Queries/QuizPublishing` reads publish status. The other features handle reviews, saved quizzes and images.
- **Contracts:** `backend/QuizMate.Contracts/{Quizzes,QuizReviews,SavedQuizzes,QuizImages}/`.

## Persistence

Tables: `Quizzes`, `Questions`, `Answers`, `quiz_publish_trackings`, `quiz_reviews`, `SavedQuizzes`.

- **Draft/Publish copies:** Authoring quizzes hold editable questions/answers. `Quiz.Publish` clones new or changed content into a `PublishedCopy` row (`OriginalQuizId` -> authoring row; authoring `PublishedId` -> latest copy), constrained by `ck_quizzes_published_copy`. Quiz URLs use the ID of the authoring row.
- **No clone without changes:** when `Quiz.HasContentToPublish()` is false, publishing keeps the current copy. Unreferenced old copies are never deleted yet.
- **Concurrency & uniqueness:** `Quiz.Version` (`xmin`), `ux_quiz_publish_trackings_quiz_id_in_progress`, `ux_quiz_reviews_quiz_id_author_id`, `ux_saved_quizzes_user_id_quiz_id`.
- `QuizConfiguration` maps `Tags` (`List<string>`) with a `ValueComparer` and GIN index `ix_quizzes_tags`.

## Draft revisions

Summaries omit HasUnpublishedChanges unless selected content has pending edits.

- `QuizResponse.GetSelection()` includes the authoring row's `xmin`. Result history supplies a constant zero to the shared projection so the draft version is omitted. Keep the PostgreSQL transaction ID out of conditional expressions with integer literals.
- `SaveDraft` initializes `HasUnpublishedChanges` from `IsPublished()`. Before first publication the flag is false but `HasContentToPublish()` is true. Given the latest copy, `RefreshPublicationState` sets the flag to `changes.Details || changes.Questions` (including ordered questions and answers). Reverting content clears it. Visibility is independent.
- Publishing or discarding clears the flag. Discard restores the publication as fresh draft rows and preserves visibility, the publication pointer and earlier attempts.
- Check management rights and the expected version before changing a draft. See [API changes](../../shared/api/changes.md) for request locations and [Studio](../../frontend/areas/studio.md) for conflict recovery.

## Jobs and realtime

- `PublishQuizJob` handles publishes exceeding `QuizPublishDefaults.InlineQuestionLimit`, delegating to `IQuizPublishExecutor` and pushing `QuizPublishSucceeded` / `QuizPublishFailed` via `IQuizPublishRealtimePusher`. Only a queued publish validates again; inline runs pass `revalidate: false`.
- `OnDeleteQuizThumbnailJob` removes unreferenced images from `IImageStorage` after commit. An image counts as referenced while any quiz, question or question bank item URL contains its public id. Bank imports copy image URLs into drafts, and trigram indexes serve the `LIKE` match. Bank item updates and deletes hand their replaced image to `IQuizImageCleaner` too.

## Uploads

- Images: 5 MB max (`ImageFileValidator.MaxImageBytes`); quiz uploads also hit the `ImageUpload` rate limit (`RateLimits:ImageUpload`).
- AI authoring moved to [AI chat](ai-chat.md) (`api/ai-conversations`, `StudioCopilot` mode).


## Permissions

`IQuizPermissionChecker` (`backend/QuizMate.Application/Quizzes/IQuizPermissionChecker.cs`) enforces quiz visibility (`IsPublic && Status == Published`, owner, or `Admin`; hidden quizzes return `404`). Reviews require completion and disallow self-review (`403`).

## Run and test

- Integration suites: `QuizTests.cs`, `QuizReviewTests.cs`, `SavedQuizTests.cs` under `backend/QuizMate.IntegrationTests/Tests/`.

## Hazards

- For authoring and library lists, [QuizRepository.GetQuery()](../../../backend/QuizMate.Infrastructure/Repositories/Quizzes/QuizRepository.cs) filters out rows with `Status == QuizStatus.PublishedCopy`.
- Deleting questions/answers already referenced by `ResultAnswer` or `QuizSessionAnswer` hits `NoAction` FK guards (`UnitOfWorkBase` translates to `409 Conflict`).
- `PublishQuizJob` consumes the public `IQuizPublishExecutor : IBackgroundJobService` through [scoped registration](../architecture/cqrs.md#feature-services-and-registration).

## Studio exam settings

Solo publications snapshot `examSettings`. Take blocks return empty questions and `accessBlock` (login, schedule, attempts, assignment). An unrevealed assigned exam blocks solo access and links to Assignments. Submissions enforce [open, close) and serialize capped attempts per student and revision. Hidden reviews redact answers. `scoreOnly` permits totals. Assignments retain separate rules. Fill-in grading accepts a codeInput flag for multiline text. Take returns the flag without accepted answers.

## Read next

- [Draft/Publish pattern](../../shared/patterns/draft-publish.md)
- [Command endpoint pattern](../patterns/command-endpoint.md)
- [Permission check pattern](../patterns/permission-check.md)

The optional practiceOnly filter on public listings excludes exam policies and the caller's unreleased classroom exams before paging.
