---
kind: architecture
title: Frontend UI review
status: as-built
owner: frontend
updated: 2026-12-11
related: [architecture/frontend-design-system]
---

# Frontend UI review

Use the `unslop-anything` skill (local agent file) for UI review requests and before handing off a change to a React screen, shared visual component, or user interaction. For a shared component, cover the affected states and representative consumers. The skill is stored in the repository and discoverable through QuizMate's `.agents/skills` links.

## Development workflow

1. **Scope the task.** Name the affected screen or flow and the action the user needs to complete. Read the current screen, its states, and the design tokens and shared components it uses. For migration work, use the current screen as the visual and behavioural baseline and follow the [frontend design system](frontend-design-system.md).
2. **Review after implementation.** Use the skill's `review` mode on that scope. Check task completion, responsive layout, accessible names, keyboard focus, and applicable loading, empty, error, and success states. For live flows, include the affected host or participant states. Use an available preview to verify the rendered UI. If a preview is unavailable, review the source and report which runtime checks remain unverified.
3. **Triage detector results.** Treat the scan as a source of leads. Verify each hit in context before reporting it, and cite the relevant file and line. For a quick code-only scan from the repository root, run `node skills/unslop-anything/scripts/detect.js <changed frontend paths> --platform web --json`. Exit code 2 means the detector found candidates. Exit code 1 means the scan was incomplete or failed.
4. **Resolve findings within scope.** For a review-only request, report findings without editing. During implementation, fix confirmed issues covered by the task using existing tokens and shared components, then recheck the changed behaviour. Preserve user flows, routes, authorization, and REST and SignalR contracts unless the task calls for a change. Use `treat` or `style` only when the user asks for visual changes of that scope.
5. **Report evidence.** Include findings, fixes, and verification limits in the handoff. Save a skill visit or wiring record only when needed for an explicitly scoped skill pass or requested follow-up. QuizMate's rule on builds and project tests applies to every skill mode.

## Skill source

QuizMate vendors [unslop-anything at commit `4282ec5e7ee369731f8db3a896bd1e919255efc9`](https://github.com/erkamyaman/unslop-anything/tree/4282ec5e7ee369731f8db3a896bd1e919255efc9/skills/unslop-anything) with its [MIT license](https://github.com/erkamyaman/unslop-anything/blob/4282ec5e7ee369731f8db3a896bd1e919255efc9/LICENSE).
