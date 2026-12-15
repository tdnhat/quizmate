---
kind: area
area: arcade
route_prefix: api/arcade
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Arcade/Commands/Arcade/ArcadeCommandService.cs
owner: backend team
status: current
updated: 2026-12-15
---

## Standalone game progress

Student-only `GET` and `PUT /api/arcade/treasure-island` use the current account. `SaveTreasureAsync` locks the student, checks the version (initially zero) and returns the next version or 409 on conflict. `AddTreasureProgress` creates `arcade_treasure_progress` keyed by student with version and JSONB state.

Only level zero accepts `run.solved`: distinct indices 0–2, count equal to `stage`. Older saves imply sequential completion.

## Owns

Topic practice tracks first-pass answers, one retry and individual review separately from Solo. The optional `treasure-island` scene requires four distinct numbers 1–99 on odd or build challenges. Retries retain the scene. See [API](../../docs/arcade/14-arcade-api.md).

## Layout and features

- **Domain (`backend/QuizMate.Domain/Arcade/`):** `ArcadeChallenge`, `ArcadeSession`, `ArcadeSessionTurn`, `ArcadeSessionAnswer`, `ArcadeChallengeProgress`, `IArcadeSessionRepository`, `IArcadeChallengeRepository`; game enum in `backend/QuizMate.Domain/Enums/ArcadeEnums.cs`. `ArcadeSession` owns the rules: `Start`, `Check`, `RetryMistakes`, `Finish`, `GetSummary`.
- **Application (`backend/QuizMate.Application/Arcade/`):** `ArcadeCommandService` (import, start, check, retry, finish) and `ArcadeQueryService` (topics, session, summary, history); shared read projections in `ArcadeResponseMapper.cs`.
- **Infrastructure:** `backend/QuizMate.Infrastructure/Repositories/Arcade/ArcadeSessionRepository.cs` and EF configurations under `backend/QuizMate.Infrastructure/Data/Configurations/Arcade/`.
- **Contracts:** `backend/QuizMate.Contracts/Arcade/ArcadeContracts.cs`. API names stay `items` and `answer`; table names are storage detail.

## Persistence

Five tables from migration `AddArcadePractice`: `arcade_challenge` (unique `(topic_id, code, revision)`), `arcade_session`, `arcade_session_turn` (a retry adds a new turn), `arcade_session_answer` (at most one per turn) and `arcade_challenge_progress` (one row per student, topic and challenge code, across revisions). Sessions pin the revision they picked; editing content means importing the same code with a higher revision.

A topic is listed only with at least 8 approved codes across at least 2 games, counted on each code's latest revision. Nothing is imported automatically from quizzes, the question bank or fixtures.

## Jobs and realtime

None. Every check updates the review list inside the same transaction.

## Catalogue and history

`ArcadeChallengeRepository.GetLatestApprovedQuery` selects the latest approved revision per topic and code for both catalogue counts and session creation. Redis stores only playable topic IDs and counts for 60 seconds under `arcade:playable-counts:v1`. Import invalidates this key after saving. A failed cache read falls back to PostgreSQL. Concurrent cache fills or failed invalidations can leave counts stale until expiry.

`ITopicRepository.GetActiveOfficialQuery` checks the full curriculum hierarchy on each read. Student progress and active session IDs are always read for the caller. History uses `ArcadeHistoryRequest` and shared paging, with a default page size of 20 and maximum 100.

## Permissions

- `POST api/arcade/challenges/import` requires `Admin` and publishes immediately (1–100 challenges, one active official topic, unique codes per batch).
- Every other route requires `Student`. Sessions are loaded by ID and owner, so another student's session returns `404`.

## Run and test

- `ArcadeSessionTests.cs` (domain rules) and `ArcadeApiTests.cs` (HTTP, ownership, concurrent submits) under `backend/QuizMate.IntegrationTests/Tests/`.

## Hazards

- `ArcadeSessionRepository.GetForUpdateAsync` locks the session and the student row (`FOR UPDATE OF s, u`) before loading turns, so concurrent checks across a learner's sessions cannot race on the review list. Keep all session writes behind it inside `ExecuteTransactionAsync`.
- `Check` is idempotent by `requestId`: the same request returns the stored answer; reusing the ID with a different answer, or answering an inactive turn, throws `ConflictException` (`409`). Clients reread the session when unsure.
- Answers are original choice IDs in the order placed, never shuffled positions; for `repair` the first element is the step index. Positions keep counting through the retry round.
- Never expose solutions before a turn is checked; `GetSummary` throws until the session is finished, and unfinished sessions stay out of history.
- Rolling back to `AddResultRetry` drops campaign and practice history.

## Read next

- [Transaction boundary pattern](../patterns/transaction-boundary.md)
- [Errors and status codes](../patterns/errors-and-status-codes.md)
- [Curriculum area](curriculum.md) (topics)
- [Results area](results.md)
