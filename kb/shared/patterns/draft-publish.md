---
kind: pattern
name: draft-publish
applies_to: [quizzes]
exemplar: [backend/QuizMate.Application/Quizzes/Publishing/QuizPublishExecutor.cs, backend/QuizMate.Domain/Quizzes/Entities/QuizPublishTracking.cs, backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizConfiguration.cs]
architecture: shared/architecture/decisions.md
related: [backend/patterns/transaction-boundary, backend/patterns/background-job, backend/patterns/realtime-push]
owner: backend team
status: current
updated: 2026-12-19
---

## When

Changing authoring, autosave, publication or runtime revision selection. Trace the editable ID, published ID, concurrency token and tracking ID through [Studio](../../frontend/areas/studio.md), save response, executor and each reader.

## Exemplar

`QuizPublishExecutor` (`backend/QuizMate.Application/Quizzes/Publishing/QuizPublishExecutor.cs`) and `QuizPublishTracking`: same-table `PublishedCopy` cloning with `xmin` stale-draft checks, inline-or-queued execution, and realtime notifications.

## Steps

1. Edit only the authoring row. Use `IQuizRepository.GetQuery()` for authoring and library lists. Follow the [draft comparison rules](../../backend/areas/quizzes.md#draft-revisions) to refresh `HasUnpublishedChanges` after saving.
   Preserve edits made during save. Publish using the version from the last completed save. Keep unsaved edits on conflicts.
2. Check any supplied `expectedDraftVersion` against `xmin` (409 on mismatch). Validate the entire draft up front without throwing on the first issue; throw `QuizPublishValidationException` (`400` with structured `errors`) so the UI shows errors grouped by question and field.
3. Create a `QuizPublishTracking` row guarded by `ux_quiz_publish_trackings_quiz_id_in_progress`.
4. Publish inline (`200 OK`) without a job manager or when question count <= `QuizPublishDefaults.InlineQuestionLimit`, or enqueue `PublishQuizJob` (`202 Accepted` with `Location` to `GetPublishStatus`).
5. Inside `IQuizPublishExecutor`, recheck the tracked `xmin` within the transaction. Reuse the current copy when `HasContentToPublish()` is false. Otherwise clone questions/answers (`Id = 0`) into a `PublishedCopy` row (`OriginalQuizId` -> authoring row), update `PublishedId` / `PublishedOn`, and commit in `ExecuteTransactionAsync`.
6. Push `QuizPublishSucceeded` / `QuizPublishFailed` via `IQuizPublishRealtimePusher` after commit; record errors on `QuizPublishTracking` so no row stays `InProgress`.
7. For `QuizSession`, `Assignment` and `Result`, keep `QuizId` on the authoring quiz and pin `PublishedId` to the copy used. Preserve grading, answer visibility, release timing and history.

## Checks

- `QuizTests` covering inline publish, async job tracking, validation errors, stale `expectedDraftVersion` (`409`), and isolated runtime copies.
- Publish A, start a session or assignment, edit and publish B. Resume the old activity on A and start a new one on the intended version. Cover stale saves, stale jobs and retries as applicable. Duplicate execution must not create another publication. Recover tracking status after reconnect.

## Gotchas

- Version new resources only when readers need stable snapshots. Compare a separate revision table with same-table copies against current mappings and ownership.

## Related

[Transactions](../../backend/patterns/transaction-boundary.md) · [Background jobs](../../backend/patterns/background-job.md) · [Realtime](../../backend/patterns/realtime-push.md) · [Shared rules](../../../AGENTS.md)
