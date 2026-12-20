---
name: qm-debug
description: Investigate unexplained QuizMate failures, regressions, intermittent behavior or slowdowns. Skip planned behavior changes and fixes with a confirmed cause and remedy.
---

# Isolate a failure

Follow [shared rules](../../../AGENTS.md).

## When to use

- A reported result differs from a known rule or working baseline.
- A failure is intermittent, environment-specific or has an unknown cause.

## When NOT to use

- The expected rule itself needs a decision. Use qm-spec.
- The cause and correction are known. Use qm-implement.
- The request is only to assess a diff. Use qm-verify.

## Narrow the cause

1. Capture expected and actual results, environment, actor, input, timing and smallest known sequence. Label reports separately from observations.
2. Compare a failing case with a working neighbor. For slowdowns compare the same workload and identify the expensive stage. For races reconstruct event order.
3. Follow the value or event across relevant boundaries. Find the first divergence, including any stale read after a successful write.
4. Pick the smallest observation that can disprove the leading hypothesis. Use available evidence within scope. If inconclusive, state the missing observation and keep the cause provisional.
5. If repair was requested, pass the reproduction, confirmed cause and remedy to qm-implement even for a small fix. Stop at diagnosis otherwise. Apply the pattern rule before any novel solution.
6. Specify a regression case that fails before the fix and a neighboring case that must stay intact. Compare outcomes where authorized.

## Output

Report reproduction, evidence, cause and confidence, correction or next diagnostic step, and regression status. Keep diagnosis-only work read-only.
