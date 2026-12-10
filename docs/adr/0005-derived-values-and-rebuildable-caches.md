# ADR 0005 — Compute derived values in code and store caches in rebuildable Redis keys

Date: 2026-12-10

Status: Accepted

## Context

Previously, `Quiz` stored derived columns (`QuestionCount`, `Rating`, `Completions`) updated via domain events (`QuizReviewChangedDomainEvent`, `QuizCompletedDomainEvent`), `LockForUpdateAsync`, and `IncrementCompletionsAsync` ([ADR 0004](0004-atomic-answer-and-completion-writes.md)). Maintaining those denormalised columns created lock contention, risked drift from source rows, and coupled `Result` and `QuizReview` writes to `Quiz` row updates.

At the same time, per-quiz solo leaderboards need fast top-N and current-user rank lookups plus live updates when new results are submitted, without scanning and sorting all `Results` on every request or storing leaderboard state as database columns.

## Decision

1. **No derived columns in PostgreSQL.** Compute derived values in queries and code from their source tables (`Questions`, `QuizReviews`, `Results`, `QuizSessionAnswers`). `Quiz.QuestionCount`, `Quiz.Rating`, `Quiz.Completions`, `QuizSessionParticipant.Score`, and `Result.PassRate` are computed rather than stored.
2. **Rebuildable Redis caches for read-heavy rankings.** Store per-quiz solo leaderboards in Redis sorted sets (`quizmate:leaderboard:{quizId}`), never as database columns. `Results` in PostgreSQL remains the source of truth.
3. **Out-of-transaction updates via Hangfire.** `Result.Submit` raises `ResultSubmittedDomainEvent(QuizId, UserId)`. `ResultSubmittedDomainEventHandler` enqueues `UpdateQuizLeaderboardJob` via `IBackgroundJobManager`. `TransactionalJobFlushInterceptor` holds the job until the database transaction commits and deletes it on rollback.
4. **Self-healing expiration and rebuilds.** Leaderboard keys expire after 7 days. Cache misses rebuild from PostgreSQL under a `SET NX` distributed lock (`TryAcquireRebuildLockAsync`), and `RebuildQuizLeaderboardsJob` periodically replaces recent leaderboards atomically via temporary key + `RENAME`.

## Consequences

- `Result` and `QuizReview` writes no longer lock or update `Quiz` rows.
- `QuizCompletedDomainEvent`, `QuizReviewChangedDomainEvent`, `IQuizRepository.LockForUpdateAsync`, `IQuizRepository.IncrementCompletionsAsync`, and `IQuizReviewRepository.GetAverageRatingAsync` are removed.
- Leaderboards are eventually consistent after result submission (trailing by Hangfire worker pickup delay) and remain fully recoverable if Redis is flushed or restarted.
