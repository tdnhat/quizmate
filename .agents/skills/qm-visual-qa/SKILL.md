---
name: qm-visual-qa
description: Review rendered QuizMate screens against Stitch or approved component references, including responsive layout, themes and interaction states. Leave fixes to qm-implement and broader acceptance to qm-verify.
---

# Visual QA

Follow [shared rules](../../../AGENTS.md).

## Compare the same state

- Reuse the [design decision](../../../docs/workflow.md#ui-design-and-comparison). Open the reference and running route at matching dimensions, role, locale, theme and state. Record revision, environment, data source and viewport. For shared primitives inspect representative consumers as well as the gallery.
- Follow the [UI review guide](../../../kb/frontend/architecture/frontend-ui-review.md) and [guardrails](../../../docs/design-system/ui-ux-guardrails.md). Compare hierarchy, spacing, typography, tokens, icons, wrapping, overflow and action placement. Separate approved adaptations from unexpected differences.
- Run the optional Impeccable detector (`impeccable detect --changed --json` or a URL/viewport pass) per the [UI review guide](../../../kb/frontend/architecture/frontend-ui-review.md) and triage hits against approved Stitch frames and `ui-ux-guardrails.md`.
- Exercise affected controls with keyboard and touch where available. Check focus, narrow layouts, long copy, loading, empty, error, retry and success as relevant. For editors reopen the saved draft and distinguish publication. Identify emulation and fixtures explicitly.
- When a frame covers only one theme or width, assess other variants against approved responsive rules and tokens. Label that evidence separately from direct frame comparison.

## Report

Keep review read-only. Attach or reference sanitized paired captures where available. For each discrepancy give the route, state, reference, observed difference, impact and smallest correction. Repeat the affected comparison after a fix. If the app or reference is inaccessible, mark that comparison Blocked and report any independent observations.

Feed evidence into the existing [AC record](../../../docs/verification.md#delivery-record) once. A static capture cannot prove interaction or persistence. Route unresolved design choices to qm-design.
