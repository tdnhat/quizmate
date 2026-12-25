---
kind: architecture
title: Frontend UI review
status: as-built
owner: frontend
updated: 2026-12-25
related: [frontend/architecture/frontend-design-system]
---

# Frontend UI review

Use the [review workflow](../../../.agents/skills/qm-verify/SKILL.md) for React screens and interactions. For shared components cover affected states and representative consumers.

## Development workflow

1. **Scope the task.** Name the affected screen or flow and the action the user needs to complete. Read the current screen, its states, and the design tokens and shared components it uses. For migration work, use the current screen as the visual and behavioural baseline and follow the [frontend design system](frontend-design-system.md).
2. **Review after implementation.** Check task completion, responsive layout, accessible names, keyboard focus, and applicable loading, empty, error, and success states. For live flows, include the affected host or participant states. Use an available preview to verify the rendered UI. If a preview is unavailable, review the source and report which runtime checks remain unverified.
3. **Run and triage Impeccable.** Read [PRODUCT.md](../../../PRODUCT.md), [DESIGN.md](../../../DESIGN.md), and `.impeccable/config.json`. When installed locally (install with `npx impeccable install --providers=antigravity --project`), run `.agent/skills/impeccable/scripts/impeccable.cmd detect --changed --json` on Windows (or `npx impeccable detect --changed --json` cross-platform) from the repo root. Treat findings as leads verified in context against Light Cyan tokens, Stitch references, and [UI/UX guardrails](../../../docs/design-system/ui-ux-guardrails.md), citing file and line. Exit code `2` indicates findings; exit code `1` indicates an incomplete or failed scan. Interactive commands (`/impeccable critique`, `/impeccable audit`, `/impeccable polish`, `/impeccable harden`, `/impeccable doctor`) remain subordinate to Stitch parity, Light Cyan tokens, and QuizMate's build/test authorization rules.
4. **Resolve findings within scope.** For a review-only request, report findings without editing. During implementation, fix confirmed issues covered by the task using existing tokens and shared components, then recheck the changed behaviour. Preserve user flows, routes, authorization, and REST and SignalR contracts unless the task calls for a change.
5. **Report evidence.** Include findings, fixes, and verification limits in the handoff. Save a skill visit or wiring record only when needed for an explicitly scoped skill pass or requested follow-up. QuizMate's rule on builds and project tests applies to every skill mode.

## Skill source

Optional design vocabulary and deterministic detector — [Impeccable](https://impeccable.style) ([pbakaus/impeccable](https://github.com/pbakaus/impeccable)), configured for Antigravity via `.agent/skills/impeccable/` (local, gitignored) with shared project context in `PRODUCT.md`, `DESIGN.md`, and `.impeccable/config.json`.
