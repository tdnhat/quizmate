---
name: quizmate-feature-review
description: Review a QuizMate diff for regressions, missed consumers, UI behavior and handoff readiness. Leave implementation untouched for review-only requests.
---

# Review observable behavior

[Shared rules](../../AGENTS.md) apply to scope, verification and KB updates.

For review-only requests keep the checkout unchanged. Determine the requested base, inspect the actual diff, staged changes and relevant untracked files. Separate pre-existing issues from introduced behavior. Follow one changed user action through the real code before reporting a defect.

| Change | Evidence to inspect |
| --- | --- |
| Contract | Use `python3 -B tools/kb.py resolve GET /api/subjects` with the changed route and `fe-api` with the operation ID. Compare binding, anonymous access, JSON nulls, paging, status and Location against all callers. Search source for dynamically built paths. |
| Access | Try the same parent and child IDs with a different account, revoked membership or hidden parent. Check list counts, details, cache scope and realtime recipients together. |
| Write | Follow a duplicate request, stale version or failure between writes. Check the database guard, rollback, job timing and whether an ID-only response actually refreshes dependent UI. |
| Read | Check translation against the configured provider, stable paging, query count, tie-breaking and invalidation. For grouped results confirm all projected fields belong to the same winning row. |
| UI | Inspect loading, empty, retry, keyboard, narrow viewport and unsaved input. Check that one error produces one message. For a shared component inspect a real consumer per affected interaction. |
| Realtime | Trace duplicate delivery, missed messages and reconnect back to REST. Check that a refetch cannot replace newer input or re-expose another user's private state. |

Choose only applicable rows. Inspect the nearest existing regression specs. If builds or tests were requested, use the relevant project commands from the digests and distinguish verified behavior from source inspection. Otherwise give the focused reproduction that would settle uncertainty.

Lead with concrete findings by severity, each with file and line, triggering inputs, impact and a minimal fix. If none, say so and state residual coverage gaps. For implementation handoff include the actual checks and any remaining migration, rollout or manual verification needs.
