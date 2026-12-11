---
name: quizmate-draft-publish
description: Design, refactor, or review Draft/Publish lifecycles in QuizMate — published copies, pre-publish validation, publish tracking with background jobs and realtime notices, version restore, and runtime version pinning.
---

# QuizMate Draft / Publish lifecycle

Use this skill when designing or reviewing an authorable QuizMate entity with a Draft/Publish lifecycle (e.g. `Quiz`, Question Banks, Assessments, Study Sets, Templates). Read [Draft/Publish patterns](references/draft-publish-patterns.md) for the general architecture and [Applying Draft/Publish to QuizMate](references/quizmate-application.md) for how `Quiz` implements it. Combine with [QuizMate backend change](../quizmate-backend-change/SKILL.md) and [QuizMate EF migration](../quizmate-ef-migration/SKILL.md) when implementing.

## Quiz publishing rule

The authoring row in `Quizzes` always holds the draft as relational questions and answers. Publishing clones it into a new `Quizzes` row with status `PublishedCopy` (every cloned row starts with `Id = 0`), and the authoring row points `published_id` / `published_on` at the copy. The flow is:

1. `POST /api/quizzes/{id}/publish` checks `expectedDraftVersion` (`409`).
2. Validate the whole draft; return every problem at once (`QuizPublishValidationException` → `400` with `errors`).
3. Record a `quiz_publish_trackings` row (one `InProgress` per quiz) with the caller's `Ws-Connection-Id`.
4. Publish inline for small drafts, or enqueue `PublishQuizJob` above `QuizPublishDefaults.InlineQuestionLimit` (`202 Accepted`).
5. `IQuizPublishExecutor` rechecks `xmin`, clones and advances the pointer in one commit, then pushes `QuizPublishSucceeded` / `QuizPublishFailed` through `WebSocketHub`. `GET /api/quizzes/{id}/publish-trackings/{trackingId}` is the fallback.

Keep original quiz IDs for Library, Studio and saved quizzes; pin sessions and results to a published copy. See [the QuizMate reference](references/quizmate-application.md).

## General Draft/Publish rules

1. **Choose an archetype** (details in the patterns reference):
   - **A — Root + Version table + always-present Draft**: default for rich relational authorables that need history, diffs and restore.
   - **B — Same-table published copies**: what `Quiz` uses. Scope root reads (`GetQuery()` excludes copies), keep runtime references on copies, and let database cascades remove copies with the root.
   - **C — Root + JSONB draft**: only for small authorables whose draft is always loaded whole and never queried.
2. **Enforce invariants in PostgreSQL:** filtered unique indexes (at most one Draft / one in-progress publish per root), `ck_` checks that relax required columns for drafts, enum-as-string with `EnumCheckConstraint.In<T>`. Keep anything filtered, joined, FK-referenced or concurrency-checked in typed columns, not JSON.
3. **Lifecycle operations:** edit only the draft and set `HasUnpublishedChanges`; validate incomplete content without throwing on the first error; publish in one transaction with a stale-draft check; first publish activates, later publishes keep archived/inactive state; reactivate never publishes the draft; restore copies a historical version into the draft and requires an explicit publish.
4. **Pin runtime executions** (`QuizSession`, `Result`, attempts) to the immutable published version captured when they start.
5. **Side effects after commit only:** realtime notices, domain events and jobs go through the transaction-aware `IBackgroundJobManager` or run after `ExecuteTransactionAsync` returns. Record failures on the tracking row so no publish stays `InProgress`.
