---
name: qm-spec
description: Brainstorm or challenge QuizMate ideas, assess feasibility, define requirements and acceptance criteria, or plan implementation, rollout or QA. Skip fault isolation, known fixes and requests to implement settled behavior.
---

# Define the outcome

Follow [shared rules](../../../AGENTS.md).

## Choose the requested output

Read only the references needed for this request. Stop at the requested deliverable.

| Request | Path |
| --- | --- |
| Explore, challenge or compare ideas, or resolve an open product rule | [Brainstorm](references/brainstorming.md). Return options, recommendation and remaining decisions. |
| Define agreed behavior | Write the spec below. Reuse decisions already made. |
| Plan work | Reuse the spec or state the minimum outcome and checks. [Plan](references/implementation-planning.md), then [review the draft](references/plan-review.md) before handing it off. |
| Brainstorm and plan | Resolve material choices first, then carry decisions into the spec and reviewed plan. |

Route unexplained failures to qm-debug and technical pattern research to qm-pattern. For requested edits with settled behavior use qm-implement or qm-refactor. For standalone review use qm-verify. A local bug with a known fix needs only the [short path](../../../docs/workflow.md#bug-report).

## Establish current behavior

Resolve [current and historical issue references](../../../docs/workflow.md#linear-identifiers). Check whether the QM issue actually covers the outcome. Treat adjacent rollouts as context. Use targeted KB guidance and source to trace one action from its caller through the owner to the visible result and any persisted read-back. For tooling identify the consumer and artifact. Cite evidence, identify the remaining gap and distinguish assumptions from confirmed decisions.

## Write the spec

Name the actor, starting state, action, visible outcome, business rules and exclusions. Cover relevant UI states, permission boundaries and failure cases. Preserve existing AC IDs and approvals for unchanged scope. Give each new independently failing outcome a distinct proposed ID, precondition, action and observable check. List relevant combinations of roles, types and states.

For UI work, identify affected routes and states. Use [qm-design](../qm-design/SKILL.md) for the design step when in scope. Carry approved references and open decisions into the plan.

Organize proposed work by [epic and independently deliverable child](../../../docs/workflow.md#epics-and-issues). Keep the spec separate from the technical plan. Return drafts in chat unless authorized to update Linear. Leave implementation, repository files and execution untouched during planning.
