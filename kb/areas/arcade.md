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

## Owns

Topic-based practice for students (`ArcadeController`): imported challenge revisions, practice sessions built from four games (`recall`, `odd`, `build`, `repair`), first-pass grading, one retry round for mistakes, and a per-student review list. It is separate from `Result` and the `analytics` mistake notebook. Product and API notes live in `docs/arcade/14-arcade-api.md`.

## Layout and features

- **Domain (`backend/QuizMate.Domain/Arcade/`):** `ArcadeChallenge`, `ArcadeSession`, `ArcadeSessionTurn`, `ArcadeSessionAnswer`, `ArcadeChallengeProgress`, `IArcadeSessionRepository`; game enum in `backend/QuizMate.Domain/Enums/ArcadeEnums.cs`. `ArcadeSession` owns the rules: `Start`, `Check`, `RetryMistakes`, `Finish`, `GetSummary`.
- **Application (`backend/QuizMate.Application/Arcade/`):** `ArcadeCommandService` (import, start, check, retry, finish) and `ArcadeQueryService` (topics, session, summary, history); shared read projections in `ArcadeRead.cs`.
- **Infrastructure:** `backend/QuizMate.Infrastructure/Repositories/Arcade/ArcadeSessionRepository.cs` and EF configurations under `backend/QuizMate.Infrastructure/Data/Configurations/Arcade/`.
- **Contracts:** `backend/QuizMate.Contracts/Arcade/ArcadeContracts.cs`. API names stay `items` and `answer`; table names are storage detail.

## Persistence

Five tables from migration `AddArcadePractice`: `arcade_challenge` (unique `(topic_id, code, revision)`), `arcade_session`, `arcade_session_turn` (a retry adds a new turn), `arcade_session_answer` (at most one per turn) and `arcade_challenge_progress` (one row per student, topic and challenge code, across revisions). Sessions pin the revision they picked; editing content means importing the same code with a higher revision.

A topic is listed only with at least 8 approved codes across at least 2 games, counted on each code's latest revision. Nothing is imported automatically from quizzes, the question bank or fixtures.

## Jobs and realtime

None. Every check updates the review list inside the same transaction.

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
- Rolling back to `AddResultRetry` drops all five tables and their history.

## Read next

- [Transaction boundary pattern](../patterns/transaction-boundary.md)
- [Errors and status codes](../patterns/errors-and-status-codes.md)
- [Curriculum area](curriculum.md) (topics)
- [Results area](results.md)


## Student practice UI

The topic grid at `/arcade` applies filters before prioritizing unfinished sessions, then topics with mistakes. Each Continue link uses that topic's `activeSessionId`. The summary uses `correctedPositions` to collapse corrected explanations and shows unresolved mistakes first. The review action uses the current topic's `reviewCount`, which can change after a session finishes. History keeps the original first-pass score. See [frontend flow](../../docs/arcade/15-arcade-frontend.md).

## Treasure Island campaign

Student campaign saves use `arcade_treasure_progress` (student_id primary key, version and jsonb state). SaveTreasureAsync locks the student before reading or inserting and rejects stale versions. The campaign is independent of graded practice and Solo. See [API and rollout](../../docs/arcade/14-arcade-api.md).
