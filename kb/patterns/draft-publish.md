---
kind: pattern
name: draft-publish
applies_to: [quizzes]
exemplar: [backend/QuizMate.Application/Quizzes/Publishing/QuizPublishExecutor.cs, backend/QuizMate.Domain/Quizzes/Entities/QuizPublishTracking.cs, backend/QuizMate.Infrastructure/Data/Configurations/Quizzes/QuizConfiguration.cs]
architecture: architecture/decisions.md
related: [patterns/transaction-boundary, patterns/background-job, patterns/realtime-push]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Implementing or extending Draft/Publish lifecycles, published copies, pre-publish validation, publish tracking, or runtime version pinning.

## Exemplar

`QuizPublishExecutor` (`backend/QuizMate.Application/Quizzes/Publishing/QuizPublishExecutor.cs`) and `QuizPublishTracking`: same-table `PublishedCopy` cloning with `xmin` stale-draft checks, inline-or-queued execution, and realtime notifications.

## Steps

1. Keep the editable draft in the authoring `Quiz` row; edit only the draft and mark `HasUnpublishedChanges`. Authoring/library queries must call `ExcludePublishedCopies()` (`QuizQueryExtensions`).
2. Validate the entire draft up front without throwing on the first issue; throw `QuizPublishValidationException` (`400` with structured `errors`) so the UI shows all question/field errors at once.
3. Check `expectedDraftVersion` (`xmin` -> `409 Conflict`) and create a `QuizPublishTracking` row guarded by `ux_quiz_publish_trackings_quiz_id_in_progress`.
4. Publish inline (`200 OK`) when question count <= `QuizPublishDefaults.InlineQuestionLimit`, or enqueue `PublishQuizJob` (`202 Accepted` with `Location` to `GetPublishStatus`).
5. Inside `IQuizPublishExecutor`, recheck `xmin`, clone questions/answers (`Id = 0`) into a `PublishedCopy` row (`OriginalQuizId` -> authoring row), update `PublishedId` / `PublishedOn`, and commit in `ExecuteTransactionAsync`.
6. Push `QuizPublishSucceeded` / `QuizPublishFailed` via `IQuizPublishRealtimePusher` after commit; record errors on `QuizPublishTracking` so no row stays `InProgress`.
7. Pin runtime executions (`QuizSession.PublishedId`, `Result.QuizId`) to the `PublishedCopy`.

## Checks

- `QuizTests` covering inline publish, async job tracking, validation errors, stale `expectedDraftVersion` (`409`), and isolated runtime copies.

## Gotchas

- Always verify `skills/quizmate-draft-publish/SKILL.md` when designing a new authorable entity (Archetype A version table vs Archetype B same-table copy).

## Related

`patterns/transaction-boundary`, `patterns/background-job`, `patterns/realtime-push`, `skills/quizmate-draft-publish/SKILL.md`.
