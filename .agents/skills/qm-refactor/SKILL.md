---
name: qm-refactor
description: Restructure QuizMate code or optimize internals while preserving observable behavior. Skip new capabilities, changed business rules and unresolved failures.
---

# Preserve behavior while changing structure

Follow [shared rules](../../../AGENTS.md).

## When to use

- Simplify ownership, remove duplication or replace an internal implementation.
- Optimize a known bottleneck under an unchanged contract.

## When NOT to use

- The bottleneck or fault has yet to be isolated. Use qm-debug.
- The requested outcome changes external behavior. Use qm-implement.
- Only an assessment or plan is requested. Use qm-verify or qm-spec.

## Establish equivalence

1. State the structural problem and the improvement to demonstrate. For optimization identify a baseline workload and metric.
2. List callers and observable invariants. Include applicable return values, errors, access, ordering, side effects and persisted state.
3. Select representative inputs and a boundary case. Inspect existing coverage and capture expected outcomes before editing. Add characterization cases if needed.
4. Compare responsibilities before extracting shared code. Similar syntax alone is insufficient. Use qm-pattern for an unfamiliar design.
5. Make small reversible changes. Move callers together and search for remaining references, including registration and dynamic lookup, before removing old paths.
6. Compare the same cases before and after. Separate any discovered bug from the refactor. If behavior must change, surface the decision before expanding scope.

## Output

Report the structural change, preserved invariants, before/after evidence and remaining uncertainty. Claim performance gains only with comparable measurements.
