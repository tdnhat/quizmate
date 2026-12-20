---
name: quizmate-review
description: Review QuizMate features and bug fixes against acceptance criteria. Inspect the diff for regressions, missed consumers, UI behavior and handoff readiness. Leave implementation untouched for review-only requests.
---

# Review observable behavior

[Shared rules](../../AGENTS.md) apply to scope, verification and KB updates.

Match the requested scope and issue criteria to the diff. For bugs, check the reproduction, root cause and preserved behavior. For review-only requests keep the checkout unchanged. Determine the requested base, inspect the actual diff, staged changes and relevant untracked files. Separate pre-existing issues from introduced behavior. Follow one changed user action through the real code before reporting a defect.

| Change | Evidence to inspect |
| --- | --- |
| Contract | Use `python3 -B tools/kb.py resolve GET /api/subjects` with the changed route and `fe-api` with the operation ID. Compare binding, anonymous access, JSON nulls, paging, status and Location against all callers. Search source for dynamically built paths. |
| Access | Try the same parent and child IDs with a different account, revoked membership or hidden parent. Check list counts, details, cache scope and realtime recipients together. |
| Write | Follow a duplicate request, stale version or failure between writes. Check the database guard, rollback, job timing and whether an ID-only response actually refreshes dependent UI. |
| Read | Check translation against the configured provider, stable paging, query count, tie-breaking and invalidation. For grouped results confirm all projected fields belong to the same winning row. |
| UI | Inspect loading, empty, retry, keyboard, narrow viewport and unsaved input. Check that one error produces one message. For a shared component inspect a real consumer per affected interaction. |
| Realtime | Trace duplicate delivery, missed messages and reconnect back to REST. Check that a refetch cannot replace newer input or re-expose another user's private state. |

Use only applicable rows. Compare the delivered revision with every AC, including each listed type and state. Check regression coverage and changed KB facts. Use the [delivery record](../../docs/verification.md#delivery-record) once. Separate source inspection, later fixes and executed checks. Suite totals alone cannot establish a specific outcome.

Lead with findings by severity, each with file and line, trigger, impact and minimal fix. If none, state residual gaps. At handoff identify pending review, migration, rollout or Linear updates. Apply the [Done criteria](../../docs/workflow.md#from-intake-to-handoff) before reporting completion.
