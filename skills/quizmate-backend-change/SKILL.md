---
name: quizmate-backend-change
description: Implement QuizMate .NET operations, HTTP endpoints, access rules, jobs, EF Core migrations, backfills, publishing and runtime version selection.
---

# Change one backend operation

[Shared rules](../../AGENTS.md) apply to scope, verification and KB updates.

Start from the approved behavior or failing case. Use the [coding conventions](../../kb/architecture/coding-conventions.md). For HTTP work check the [endpoint standard](../../kb/architecture/api-endpoints.md), resolve the route and inspect frontend consumers. Compare the nearest controller and integration tests. Use `python3 -B tools/kb.py exemplar command-endpoint` or `query-endpoint` for a working path.

Use [service registration](../../kb/architecture/cqrs.md#feature-services-and-registration) for feature, job and realtime contracts. Extract a shared service at the area root only when multiple callers share its responsibility and contract.

## Contract and ownership

- Keep routing, binding, authorization attributes and HTTP result mapping in Api. Check the generated Location on 201/202 and route collisions. Convert `IFormFile` to `FileUpload` here.
- Reuse the area's message and forwarding handler convention. Inject repositories through constructors in the owning feature service. Keep entity invariants on the entity, shared visibility in a permission checker and orchestration in Application.
- Check parent visibility and child membership together. Follow `kb/patterns/permission-check.md` for anonymous and hidden parents. Use fixed messages such as `new NotFoundException("Quiz not found.")`. Verify a foreign child ID cannot access another parent's data.

## Choose the affected path

**Write.** Preserve established responses. For a new write prefer an ID or 204 and let clients refetch. Return immediate data where needed, such as a fresh token, draft version or tracking ID. Map the specific uniqueness conflict and keep its database constraint. Save once when possible. For multi-save work use `kb/patterns/transaction-boundary.md`. Load tracked state inside the retry delegate and pass a named cancellationToken. Keep external effects after commit or use the existing transaction-aware job manager.

**Read.** Follow [persistence rules](../../kb/architecture/persistence.md) and apply access filters before counts and paging. Batch lookups by ID set. Project with a translatable selection, deterministic tie-breaker and cancellation. Avoid writes or a unit of work in query services. For grouped best-row reads see `backend/QuizMate.Domain/Assignments/AssignmentGrade.cs`. Select the winning ID then join for its fields so EF can translate the projection and both scores come from one attempt.

**Side effects.** Trace retries, duplicate delivery and rollback using `kb/architecture/jobs-and-realtime.md`. Ensure cache keys include visibility scope and invalidate dependent reads after commit. Specify recovery when the queue or cache is unavailable.

## Evidence

Map the criteria or bug reproduction to focused cases following `kb/patterns/integration-test.md` for success plus the affected failure boundary. Use PostgreSQL coverage for translation and concurrency. The read-only `./skills/quizmate-backend-change/scripts/check-conventions.sh` flags common source violations and does not prove runtime correctness.
