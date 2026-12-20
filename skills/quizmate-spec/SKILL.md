---
name: quizmate-spec
description: Scope QuizMate features and improvements, diagnose bugs, compare reuse or plan refactors and QA. Use for Linear intake, spec review and planning before implementation.
---

# Specify the change

Follow [root rules](../../AGENTS.md). For analysis only, return the proposal in chat. Update Linear only within the requested scope.

For a local bug with an agreed rule and no data, contract, permission or concurrency risk, capture reproduction, expected vs actual, cause, fix and a regression case. Skip a separate plan. Expand if investigation exposes a wider boundary.

## Establish the baseline

Read the issue, relevant decisions and criteria. Separate observed behavior, requested behavior and assumptions. Check the actor, permission boundary and state most likely to break. For an existing operation substitute its route and ID below.

```sh
python3 -B tools/kb.py resolve POST /api/quizzes/1/reviews
python3 -B tools/kb.py fe-api QuizReview.Submit
python3 -B tools/kb.py exemplar command-endpoint
```

For new behavior use `search` and `fe-search`. Trace caller, handler, service, entity and read-back where applicable. Inspect dynamic callers and background consumers. Reuse an owner when the invariant and lifecycle match. Similar code alone does not justify a shared service or new table.

## Choose the output

- **Feature / Improvement.** Separate spec and plan. Give each independent outcome a stable AC ID and a check, including a denied or invalid action. For multiple types or states name every combination to cover. Identify affected files, contracts, persistence, refresh and compatibility.
- **Bug Report.** Record minimal steps, environment, expected and actual results. Distinguish suspected and confirmed causes. State the smallest correction, a failing regression case and a neighboring behavior to preserve. If the expected rule changes, use the feature path.
- **Refactor / Tech Debt.** Name the invariant and compare before and after with equivalent inputs.
- **QA / Rollout Phase.** Identify dependencies, roles, environments, routes and required evidence.

Identify unresolved product decisions and who can settle them. Record existing approval without asking again. For a plan-only request stop here.
