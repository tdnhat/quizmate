# Applying Draft / Publish to QuizMate

> Architectural reference. Do not change routes, schemas or contracts unless the feature task asks for it.

## 1. How Quiz publishes

- **Authoring row:** owns the quiz ID, slug, owner, visibility, lifecycle (`Draft`, `Published`, `Archived`), `published_id`, `published_on` and `has_unpublished_changes`. Its questions and answers are the draft; autosave (`SaveDraft`) validates leniently, full saves strictly. Draft IDs stay stable across publishes.
- **Published copy:** a `Quizzes` row with `Status = PublishedCopy` and `original_quiz_id` pointing at the authoring row. It reuses the slug (the slug index is filtered to non-copies) and owns cloned questions and answers. Copies are never edited (`EnsureAuthoringQuiz` rejects them).
- **Publish request** (`POST /api/quizzes/{id}/publish`):
  1. `expectedDraftVersion` must match `xmin` → else `409`.
  2. `Quiz.GetPublishErrors()` plus the category check → `QuizPublishValidationException` (`400`, `errors[]` with `questionIndex`, `field`, `message`).
  3. Insert `QuizPublishTracking` (`InProgress`, `ExpectedVersion`, `ConnectionId` from `Ws-Connection-Id`). The filtered unique index `ux_quiz_publish_trackings_quiz_id_in_progress` turns a concurrent publish into `409`.
  4. More than `QuizPublishDefaults.InlineQuestionLimit` questions → enqueue `PublishQuizJob` in the same transaction and return `202` with the tracking. Otherwise run `IQuizPublisher` during the request and return `200` with the tracking and the authoring `quiz`.
- **`IQuizPublisher.RunAsync`:** in one transaction, reload the tracking (no-op unless `InProgress`) and the quiz, recheck `ExpectedVersion`, `quiz.Publish(now)` (clone with `Id = 0`, set pointer, Draft → Published, archived stays archived), save, `tracking.Succeed`. On failure write `Failed` + message with a bulk update. After commit, push `QuizPublishSucceeded` / `QuizPublishFailed` on `QuizPublishHub` to the stored connection.
- **Frontend:** `features/quizzes/services/quizPublisher.ts` connects `WebSocketHub`, sends the connection ID, shows a loading toast and settles on the realtime notice or by polling `GET /api/quizzes/{id}/publish-trackings/{trackingId}`.
- **Runtime pinning:** `Result` and `QuizSession` store the authoring `QuizId` and the copy `PublishedId`; their answers store the copy ID as `QuizId` with composite FKs to `(Id, PublishedId)`. Public reads, take-quiz and saved quizzes read the copy; owner and admin lists read the draft.
- **Archive / Reactivate:** availability of the authoring row only. Reactivate requires a published copy and leaves draft edits unpublished.
- **Delete:** `ExecuteDeleteAsync` on the authoring row; cascades remove copies, results, sessions and trackings.

## 2. Remaining gaps

| Area | Current state | When to address |
| --- | --- | --- |
| Broken references | Category deletion requires reassignment; there is no `IsBroken` state for external dependencies. | When quizzes reference shared bank items, media or other entities that can be deactivated. |
| Version restore | Old copies are kept while results or sessions use them, but there is no copy-to-draft restore. | Clone a copy's questions into the draft, set `HasUnpublishedChanges`, require an explicit publish. |
| Stable question identity | Copies get new question IDs and no cross-version `ReferenceKey`. | Add `Guid ReferenceKey` to `Question` for cross-version analytics, diffs or restore. |
| Old copy cleanup | Unused historical copies are never purged. | Add a batched cleanup job that deletes copies with no results, sessions or current pointer. |

## 3. Choosing an archetype for new features

- **Archetype A (`Entity` + `EntityVersion`)** when children need FKs and queries in draft state, versions need diffing or restore, or long-running executions pin versions.
- **Archetype B (same-table copies)** when the entity already has one table and its readers can be scoped with a status filter — the `Quiz` model.
- **Archetype C (JSONB draft)** only when the draft is loaded whole by one editor and never queried; extract any FK into a typed column.
- Use a **publish tracking table + background job + realtime notice** whenever publishing may clone many rows; keep the inline path for small payloads so the common case returns the result directly.

## 4. QuizMate conventions to apply

| Concern | QuizMate rule |
| --- | --- |
| Transactions | `IUnitOfWork.ExecuteTransactionAsync(..., cancellationToken: cancellationToken)`; save the root before inserting rows that reference it. |
| Concurrency | `uint Version` (`xmin`) plus an explicit expected version → `409` via `ConflictException`. |
| Timestamps | `TimeProvider` (`_timeProvider.GetUtcNow().UtcDateTime`). |
| Schema | `ux_` / `ix_` / `ck_` naming, `EnumCheckConstraint.In<T>`, explicit `OnDelete`, per `quizmate-ef-migration`. |
| Side effects | Transaction-aware `IBackgroundJobManager`; push SignalR only after commit. Services used by public Hangfire jobs are `public interface`s registered in `DependencyInjection.cs`. |
| Reads | Query and permission services never take `IUnitOfWork` (see `IQuizPermissionChecker`). |
