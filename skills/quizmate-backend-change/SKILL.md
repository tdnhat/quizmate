---
name: quizmate-backend-change
description: Implement QuizMate .NET operations, HTTP endpoints, access rules, jobs, EF Core migrations, backfills, publishing and runtime version selection.
---

# Change one backend operation

[Shared rules](../../AGENTS.md) apply to scope, verification and KB updates.

Start with `kb/digest.md`, the owning area and `kb/architecture/api-endpoints.md`. Resolve the route and check frontend consumers. For a new operation compare the closest controller and its integration tests. Use `python3 -B tools/kb.py exemplar command-endpoint` or `query-endpoint` for a working path.

For schema or data changes follow [EF migration](../../kb/patterns/ef-migration.md). For draft, publication or pinned history changes follow [draft and publish](../../kb/patterns/draft-publish.md).

## Contract and ownership

- Keep routing, binding, authorization attributes and HTTP result mapping in Api. Check the generated Location on 201/202 and route collisions. Keep ASP.NET upload types at the boundary.
- Reuse the area's message and forwarding handler convention. Inject repositories through constructors in the owning feature service. The internal service interface extends IFeatureService for discovery. Keep entity invariants on the entity, shared visibility in a permission checker and orchestration in Application.
- Check parent visibility and child membership together. Follow `kb/patterns/permission-check.md` for anonymous and hidden parents. Use fixed messages such as `new NotFoundException("Quiz not found.")`. Verify a foreign child ID cannot access another parent's data.

## Choose the affected path

**Write.** Preserve established responses. For a new write prefer an ID or 204 and let clients refetch. Return immediate data where needed, such as a fresh token, draft version or tracking ID. Map the specific uniqueness conflict and keep its database constraint. Save once when possible. For multi-save work use `kb/patterns/transaction-boundary.md`. Load tracked state inside the retry delegate and pass a named cancellationToken. Keep external effects after commit or use the existing transaction-aware job manager.

**Read.** Apply access filters before counts and paging. Project with a translatable selection, deterministic tie-breaker and cancellation. Avoid writes or a unit of work in query services. For grouped best-row reads see `backend/QuizMate.Domain/Assignments/AssignmentGrade.cs`. Select the winning ID then join for its fields so EF can translate the projection and both scores come from one attempt.

**Side effects.** Trace retries, duplicate delivery and rollback using `kb/architecture/jobs-and-realtime.md`. Ensure cache keys include visibility scope and invalidate dependent reads after commit. Specify recovery when the queue or cache is unavailable.

## Evidence

Add focused cases following `kb/patterns/integration-test.md` for success plus the affected failure boundary. Use PostgreSQL coverage for translation and concurrency. The read-only `./skills/quizmate-backend-change/scripts/check-conventions.sh` flags common source violations and does not prove runtime correctness.
