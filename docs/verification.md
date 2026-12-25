# Verifying a QuizMate change

**Current guidance** · [Workflow](workflow.md) · [Review skill](../.agents/skills/qm-verify/SKILL.md)

Start with the approved criteria or bug reproduction. Choose only relevant checks. [Root permissions](../AGENTS.md) apply. Run builds, project tests and lint only on explicit request. Record unrun checks and their impact.

## Select evidence

| Change | What to verify |
| --- | --- |
| Feature | Exercise the actor's main path and a rejected action. Confirm the resulting state after refresh. |
| Bug | Capture the original failure and repeat the same case after the fix. Check an unaffected path. Identify the regression test or explain the manual alternative. |
| API or persistence | Verify role, ownership, invalid or stale writes, response and persisted state. Check compatibility and rollback when data changes. |
| Studio publication | Distinguish draft and published IDs. Confirm completion, refresh and the next edit. Queue acceptance alone is insufficient. |
| Realtime or jobs | Check duplicate delivery, delayed completion, reconnect and authoritative read-back as applicable. |
| UI | Check relevant roles, viewport, keyboard, focus and loading, empty, error and success states. Follow the [UI review guide](../kb/frontend/architecture/frontend-ui-review.md). |
| Refactor or rollout | Compare preserved contracts or record each required route, environment and exception. Link the previous baseline. |

For UI changes include the [visual comparison](../.agents/skills/qm-visual-qa/SKILL.md) reference, observed route and state, viewport, theme and approved differences. Distinguish direct Stitch comparisons from checks against component rules.

## Delivery record

For implementation record the [agent decision](workflow.md#self-review-and-cleanup) and reconcile the parent. Post once in Linear or the PR and link from the other. For one AC use a single line with the same fields. Remove secrets and personal data. Distinguish fixtures from real APIs, emulation from physical devices and inspection from execution.

**Delivery** · [QM child ID](workflow.md#linear-identifiers) / commit / PR · environment · role · data source

| Criterion | Check and observed result | Evidence | Verdict |
| --- | --- | --- | --- |
| AC-01 | Action, expected outcome and observation | Test name and run, CI link or capture | Pass / Fail / Not run / Blocked / Waived |

**Regression** · Preserved behavior and checks run, including failed attempts.

**Risks and review** · Pending work, owner, decision and exceptions.

**Knowledge sync** · Changed pages or reason unaffected.

Pass requires evidence for every required variant at the stated revision. A suite total, screenshot or later commit alone cannot establish earlier interaction coverage. Fail returns to implementation. Not run and Blocked stay pending. For Waived link the owner's explicit decision and residual risk. A local pass cannot establish deployment.
