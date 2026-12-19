---
name: quizmate-feature-plan
description: Plan QuizMate features, compare reuse and scope cross-stack delivery. Use for planning without implementation.
---

# Plan a vertical change

[Shared rules](../../AGENTS.md) apply to scope, verification and KB updates.

Read the relevant digest and area from the root workflow. A plan-only request ends with the plan.

1. Describe the actor, the action, the observable outcome and the one permission or state boundary most likely to break it. Separate decisions the user already made from open product choices.
2. Find the closest real flow. For an existing route, run the following from the repo root, replacing the example with the relevant route and resulting operation ID.

   ```sh
   python3 -B tools/kb.py resolve POST /api/quizzes/1/reviews
   python3 -B tools/kb.py fe-api QuizReview.Submit
   python3 -B tools/kb.py exemplar command-endpoint
   ```

   Trace the caller, handler, service, entity and read-back. For new behavior use `search` and `fe-search` to find adjacent capabilities. Inspect source for dynamic callers and background consumers.
3. Decide where the rule belongs. If two consumers share an invariant and lifecycle, point to its existing owner. If only the code shape matches, keep the behavior local. Identify which existing abstraction would change before proposing a new service or table.
4. For each changed operation record who can see it, inputs, persisted change, response and how other screens refresh. Distinguish a missing resource, inaccessible resource and stale write using the area's existing policy.
5. Order work by usable outcomes. For each phase name concrete files, observable acceptance cases and compatibility or backfill needs. Include a failure case demonstrating the key boundary. Omit layers that do not change.

For example, adding a review edit starts with the existing review and its author. Check the review list and summary consumers before proposing a second endpoint or a new cache. Use the current operation's return shape to decide what needs a refetch.
