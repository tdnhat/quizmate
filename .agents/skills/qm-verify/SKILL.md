---
name: qm-verify
description: Review QuizMate diffs, audit existing behavior, author standalone tests or verify acceptance. Skip feature planning, production fixes and root-cause investigations.
---

# Verify observable results

Follow [shared rules](../../../AGENTS.md).

## When to use

- Review a change, audit risks or evaluate AC against a revision.
- Write focused tests or execute explicitly requested checks.

## When NOT to use

- Only planning QA coverage. Use qm-spec.
- Investigating a reported failure or fixing production code. Use qm-debug or qm-implement.

## Select the requested mode

- **Review or audit.** Keep files unchanged. For a diff establish the base and target, including relevant staged, unstaged and untracked files. Separate introduced defects from existing issues.
- **Test authoring.** Edit only requested tests and necessary fixtures. Use the closest suite or [integration guidance](../../../kb/backend/patterns/integration-test.md). Assert the observable result and a failure boundary.
- **Acceptance.** Match each criterion to the actual revision, environment and evidence. Distinguish source inspection, simulations and observed runtime results.

## Check affected risks

Trace a real caller before reporting an issue. Choose relevant probes only.

| Area | Probe |
| --- | --- |
| Contract | Compare binding, status and returned shape with each affected consumer. |
| Access | Compare owner, foreign child ID and revoked access across reads and cached results. |
| Write | Trace duplicate requests, stale versions and partial failure through read-back. |
| Query | Check provider translation, tied rows and paging on representative data. |
| UI | Apply the [mandatory UI/UX guardrails](../../../docs/design-system/ui-ux-guardrails.md) during [UI review](../../../kb/frontend/architecture/frontend-ui-review.md). Trace a real consumer and recovery path. For editors, check deletion of the last correct answer, repeated submission and saved versus published state after reopening. Record theme coverage and distinguish mocked checks from real API read-back. |
| Realtime | Trace duplicate or missed delivery and reconnect with pending edits. |

For an explicitly requested C# static audit, [check-conventions.sh](scripts/check-conventions.sh) identifies leads. Confirm each in source.

For rendered UI comparisons use [qm-visual-qa](../qm-visual-qa/SKILL.md). Reuse its evidence alongside functional checks. For live rollout evidence use [qm-release](../qm-release/SKILL.md).

## Output

Lead with findings by severity, location, trigger, impact and smallest correction. If none, state coverage gaps. For tracked implementation record the [QM child ID](../../../docs/workflow.md#linear-identifiers) and apply [self-review and cleanup](../../../docs/workflow.md#self-review-and-cleanup) without waiting for manual sign-off. Keep standalone reviews read-only. For acceptance use the [delivery record](../../../docs/verification.md#delivery-record). Distinguish tests written from checks executed.
