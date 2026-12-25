---
name: qm-implement
description: Implement defined QuizMate behavior, known fixes, integrations, migrations, configuration, tooling or documentation across stacks. Skip investigation, behavior-preserving restructuring and review-only work.
---

# Deliver a defined change

Follow [shared rules](../../../AGENTS.md).

## When to use

- The intended result is clear and edits are requested.
- A bug has a confirmed cause and known correction.

## When NOT to use

- The rule is unsettled or the failure unexplained. Use qm-spec or qm-debug.
- Only internal structure should change. Use qm-refactor.
- The deliverable is a review or standalone tests. Use qm-verify.

## Locate the change

Before editing, [track the work in Linear](../../../docs/workflow.md#implementation-tracking). Confirm the [QM child ID](../../../docs/workflow.md#linear-identifiers) and parent epic even for a one-line fix.

1. Map the requested result or reproduction to its owner and consumers. Inspect the nearest maintained example and its checks.
2. Trace only affected boundaries. For HTTP use `resolve` and `fe-api` in the KB tool to compare the operation and callers. For tooling or docs locate discovery paths, scripts and references.
3. Before introducing an approach with no compatible example, follow qm-pattern. Resume with its decision.

## Read only affected guidance

| Change | Starting point |
| --- | --- |
| .NET operation | [Conventions](../../../kb/backend/architecture/coding-conventions.md), [CQRS](../../../kb/backend/architecture/cqrs.md), [HTTP](../../../kb/backend/architecture/api-endpoints.md) |
| Data or access | [Persistence](../../../kb/backend/architecture/persistence.md), [Permissions](../../../kb/backend/patterns/permission-check.md), [Transactions](../../../kb/backend/patterns/transaction-boundary.md) |
| UI or client data | [Design system](../../../kb/frontend/architecture/frontend-design-system.md), [Frontend patterns](../../../kb/frontend/patterns/) |
| Screen or interaction changes | Apply the [mandatory UI/UX guardrails](../../../docs/design-system/ui-ux-guardrails.md) before choosing controls. For editors, separate checklist results from inline errors and distinguish saved drafts from published versions. Revisit the relevant verification scenarios after editing. |
| Background or live flow | [Jobs and realtime](../../../kb/backend/architecture/jobs-and-realtime.md) |

For UI edits follow the [Stitch workflow](../../../docs/workflow.md#ui-design-and-comparison). Reuse the confirmed reference or resolve gaps with qm-design before dependent edits. After editing, pass the rendered route and reference to qm-visual-qa.

## Make the change

1. Implement the smallest complete path. Update dependent callers and read-back together. Preserve unrelated behavior.
2. Check the affected failure path, such as denied access, stale state or interrupted delivery. Add focused regression coverage where applicable.
3. Inspect the final diff for omitted consumers, outdated references and accidental scope changes.

## Output

Update the child with progress and handoff evidence. Complete [self-review](../../../docs/workflow.md#self-review-and-cleanup) and reconcile the epic. Report its ID and status, observable changes, affected contracts, coverage added and outstanding checks.
