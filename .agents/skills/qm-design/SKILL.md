---
name: qm-design
description: Define QuizMate UI flows, map routes and states to Stitch frames, prepare prompts or review design choices before coding. Use qm-spec for business rules and qm-visual-qa for rendered screens.
---

# UI design

Follow [shared rules](../../../AGENTS.md).

## Establish the reference

1. Read the issue decisions and [UI workflow](../../../docs/workflow.md#ui-design-and-comparison). Trace the actual route, role, available data and allowed actions. Identify entry, primary action, exit and recovery. Send unresolved product rules to qm-spec.
2. Start with the [route index](../../../docs/design-system/stitch-coverage.md). Inspect the matching frame in [Stitch](https://stitch.google.com/projects/13547456861229714327) or its identified export. Compare its contents with the requested state. A title match alone cannot establish coverage.
3. Apply the [design system](../../../docs/design-system/README.md) and [guardrails](../../../docs/design-system/ui-ux-guardrails.md). Map controls to shared primitives and semantic tokens. Flag conflicts with accessibility, permissions or real data and propose a specific resolution.
4. [PRODUCT.md](../../../PRODUCT.md) and [DESIGN.md](../../../DESIGN.md) carry Impeccable context; when `.agent/skills/impeccable` is installed locally, use its vocabulary (e.g. `/impeccable shape`, `/impeccable critique`) only within Light Cyan tokens, Stitch parity and CR guardrails.

## Fill gaps

For each missing design, prepare a Stitch prompt with the nearest reference, route, actor, task, real fields, Vietnamese sample copy, hierarchy, actions, viewport, theme and relevant failure states. Specify what to preserve and what to change. Use synthetic examples and omit private data.

Only submit prompts or modify the shared canvas when authorized. Preserve approved frames and inspect generated variants before proposing one. If access is missing, identify the exact export needed and continue independent mapping.

## Hand off

Group by AC and route. Include role, state, viewport, theme, frame link or export path and version, component reuse, adaptations and approval source. Mark unresolved choices explicitly. Return drafts in chat for planning. For tracked implementation record the decision in Linear and pass the agreed reference to qm-implement.
