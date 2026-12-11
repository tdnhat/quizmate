# ADR 0004 — Persist quiz answers and counters atomically

Date: 2026-12-09

Status: Superseded in part by [ADR 0005](0005-derived-values-and-rebuildable-caches.md) (the live-answer unique index remains Accepted; the stored `Quiz.Completions` counter and `QuizCompletedDomainEvent` were removed in favour of computing completions in queries and updating leaderboards asynchronously via `ResultSubmittedDomainEvent`)

## Context

Two concurrent live answer submissions could both pass the application's duplicate check. Independent solo submissions could also overwrite the quiz completion counter when both requests started from the same count.

## Decision

Enforce one stored live answer per session, participant and question with a PostgreSQL unique index. Persist the answer and participant score together, map a violation of that index to the existing SignalR conflict message, and broadcast the successful update after the save.

A graded solo result raises `QuizCompletedDomainEvent`. Its handler, `QuizCompletedDomainEventHandler`, increments the stored counter with a PostgreSQL update inside the result transaction. Failure of either write rolls back the transaction. `Rating` remains separate from completion and scoring data until a user-rating source exists.

## Consequences

The live-answer migration stops if existing records violate the unique index, preserving those records for reconciliation. The counter increments once per stored solo attempt, including genuine concurrent submissions. The API can read the updated count after commit.
