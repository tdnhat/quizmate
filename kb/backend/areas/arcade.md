---
kind: area
area: arcade
route_prefix: api/arcade
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Arcade/Commands/Arcade/ArcadeCommandService.cs
owner: backend team
status: current
updated: 2026-12-21
---

## Standalone game progress

Student-only `GET` and `PUT /api/arcade/treasure-island` use the current account. `SaveTreasureAsync` locks the student, checks the version (initially zero) and returns the next version or 409 on conflict. `AddTreasureProgress` creates `arcade_treasure_progress` keyed by student with version and JSONB state.

Only level zero accepts `run.solved`: distinct indices 0–2, count equal to `stage`. Older saves imply sequential completion.

Campaign stars are a per-level bitmask (completion 1, all coins 2, first try 4). Coin IDs are 0–2. A null run means no unfinished level. The server validates structure and unlock order, not every action. Never use campaign saves for grades, ranking or valuable rewards.

## Owns

Topic practice tracks first-pass answers, one retry and individual review separately from Solo. The optional `treasure-island` scene requires four distinct numbers 1–99 on odd or build challenges. Retries retain the scene.

## Layout and features

- **Domain (`backend/QuizMate.Domain/Arcade/`):** `ArcadeChallenge`, `ArcadeSession`, `ArcadeSessionTurn`, `ArcadeSessionAnswer`, `ArcadeChallengeProgress`, `IArcadeSessionRepository`, `IArcadeChallengeRepository`; game enum in `backend/QuizMate.Domain/Enums/ArcadeEnums.cs`. `ArcadeSession` owns the rules: `Start`, `Check`, `RetryMistakes`, `Finish`, `GetSummary`.
- **Application (`backend/QuizMate.Application/Arcade/`):** `ArcadeCommandService` (import, start, check, retry, finish) and `ArcadeQueryService` (topics, session, summary, history); shared read projections in `ArcadeResponseMapper.cs`.
- **Infrastructure:** `backend/QuizMate.Infrastructure/Repositories/Arcade/ArcadeSessionRepository.cs` and EF configurations under `backend/QuizMate.Infrastructure/Data/Configurations/Arcade/`.
- **Contracts:** `backend/QuizMate.Contracts/Arcade/ArcadeContracts.cs`. API names stay `items` and `answer`; table names are storage detail.

## Persistence

`AddArcadePractice` creates `arcade_challenge` (unique topic, code, revision), `arcade_session` (pinned revisions), `arcade_session_turn` (new on retry), `arcade_session_answer` (one per turn) and `arcade_challenge_progress` (student, topic and code across revisions).

Listing requires 8 approved codes spanning 2 games. No automatic quiz, bank or fixture imports.

## Jobs and realtime

None. Every check updates the review list inside the same transaction.

## Catalogue and history

`ArcadeChallengeRepository.GetLatestApprovedQuery` selects the latest approved revision per topic and code for listing and play. Redis caches playable IDs and counts (`arcade:playable-counts:v1`, 60s). Import invalidates after save. Read failures fall back to PostgreSQL. Races or failed invalidation can leave stale counts until expiry.

`ITopicRepository.GetActiveOfficialQuery` checks the full curriculum hierarchy on each read. Student progress and active session IDs are always read for the caller. History uses `ArcadeHistoryRequest` and shared paging, with a default page size of 20 and maximum 100.

## Permissions

- `POST api/arcade/challenges/import` requires `Admin` and publishes immediately (1–100 challenges, one active official topic, unique codes per batch). See [import examples](../../../docs/arcade/README.md#import-examples).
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
