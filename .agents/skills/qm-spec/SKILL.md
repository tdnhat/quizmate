---
name: qm-spec
description: Define QuizMate requirements, compare product options or plan work before editing. Skip known fixes, fault isolation and settled implementation tasks.
---

# Define the outcome

Follow [shared rules](../../../AGENTS.md).

## When to use

- Scope a feature, clarify a business rule or assess feasibility.
- Plan a change, rollout or QA effort without implementing it.

## When NOT to use

- Existing behavior is unexpectedly broken. Use qm-debug.
- Only the technical pattern is unknown. Use qm-pattern.
- The outcome is settled and the user wants edits. Choose qm-implement or qm-refactor.

## Work backwards from the user

1. Check that the issue covers the requested outcome. Treat a related rollout as context only. Preserve existing acceptance criteria (AC) and IDs. Label new criteria as proposals with distinct IDs.
2. Identify the actor, starting state, action and visible result. Trace one current path to its owner and read-back. For non-product tasks identify the consumer and artifact instead.
3. Mark scope and exclusions. Compare feasible options only where a choice remains. Flag product decisions that evidence cannot settle.
4. Give each independent outcome a stable AC ID and an observable check. Include a denied or invalid case when relevant. List affected combinations of roles, types and states.
5. For a plan, sequence changes by dependency. Identify affected contracts, compatibility, data recovery and rollout only where applicable. For refactors name invariants. For QA specify environments and evidence.

## Output

Separate current behavior and its evidence from proposals and assumptions. If the capability exists, identify the remaining gap before planning edits. Return AC, open decisions and a separate plan when requested. Stop at the planning boundary.
