---
kind: area
area: results
route_prefix: api/results
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/Results/Commands/Results/ResultCommandService.cs
owner: backend team
status: current
updated: 2026-12-11
---

## Owns

Solo quiz submissions, grading against published copies, attempt detail reads, user attempt history (`mine`), and admin result listings (`ResultController`).

## Layout and features

- **Domain (`backend/QuizMate.Domain/Results/`):** `Result` (+ `Result.Partial.cs`), `ResultAnswer`, `ResultSubmittedDomainEvent`, `BestQuizResult`, and `IResultRepository`.
- **Application:** `backend/QuizMate.Application/Results/{Commands,Queries}/Results/` (`ResultCommandService`, `ResultQueryService`) and `backend/QuizMate.Application/DomainEventHandlers/ResultSubmittedDomainEventHandler.cs`.
- **Contracts:** `backend/QuizMate.Contracts/Results/{Requests,Responses}/` (`SubmitResultRequest`, `SubmitResultAnswerRequest`, `ResultResponse` for one attempt, `ResultSummaryResponse` for list rows, `ResultAnswerResponse`).

## Persistence

Tables: `Results`, `ResultAnswers` configured in `backend/QuizMate.Infrastructure/Data/Configurations/Results/`.

- `Result.Submit(...)` grades the attempt against the quiz's published copy (`PublishedId`) and raises `ResultSubmittedDomainEvent` with the quiz and user IDs. After saving, the unit of work supplies the generated result ID before dispatching the event in the same transaction.
- ResultRepository filters unreleased exams before selecting the best attempt per student with PostgreSQL DISTINCT ON. The same query serves score updates, rebuilds and leaderboard details.

## Jobs and realtime

`ResultSubmittedDomainEventHandler` runs inside the `SaveChangesAsync` transaction and calls `IBackgroundJobManager.Enqueue<UpdateQuizLeaderboardJob>(...)`. `TransactionalJobFlushInterceptor` flushes the job to Hangfire only after PostgreSQL commits.

## Permissions

- A teacher can read an assignment result by ID for an active student in their own classroom when the quiz and assignment match.
- All `ResultController` routes require `[Authorize]`. `GET /api/results` requires `[Authorize(Roles = RoleNames.Admin)]`.
- A student reading their own result of an `Exam` assignment gets it with `answersRevealed = false` and no correctness, points per answer or explanations until `Assignment.AreAnswersRevealed` (see [Assignments area](assignments.md)).
- `GET /api/results/mine` filters to `ICurrentUser.Id`. Both lists return `ResultSummaryResponse` (totals, `quizId`, `quizTitle`; no quiz content or answers); the same hiding rule zeroes the totals of the caller's unreleased exam attempts.
- `GET /api/results/{id:int}` checks existence (`404`) then ownership/admin (`403 ForbiddenException` for another user's result, preserving the established contract).

## Run and test

- Integration suite: `backend/QuizMate.IntegrationTests/Tests/ResultTests.cs` (`dotnet test backend/QuizMate.IntegrationTests --filter ResultTests`).

## Hazards

- Never call leaderboard rebuilds or Redis directly inside `ResultCommandService` or `ResultSubmittedDomainEventHandler`; keep Redis updates in `UpdateQuizLeaderboardJob` after commit.
- `ResultAnswer` FKs to `Question` and `Answer` use `DeleteBehavior.NoAction` so historical graded answers stay intact.
- Keep list rows on `ResultSummaryResponse`: `ResultResponse` embeds the whole published quiz per row. Indexes `ix_results_user_id_attempted_at` (history, user FK) and `ix_results_attempted_at` (admin list, analytics windows) serve the list orderings.
- Admin search relies on `Contains` translating to `ILIKE`; do not add `ToLower`.

## Read next

- [Domain event pattern](../patterns/domain-event.md)
- [Leaderboards area](leaderboards.md)
- [Background job pattern](../patterns/background-job.md)

## Review order

ResultQueryService replays the seeded permutation against the frozen publication before restricting a retry to missed questions. Use the learner ID even when an administrator reads the result. If an assignment policy was edited after submission or cannot be verified, keep publication order and report attemptOrderKnown as false.

Owned result details include attemptsUsed, attemptLimit and canRetake. Count classroom attempts by assignment and solo attempts by publication. Recheck current publication access, schedule, attempt cap and unreleased assignments before offering another attempt.
