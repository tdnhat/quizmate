---
kind: architecture
title: Frontend UI implementation
status: as-built
owner: frontend
updated: 2026-12-21
related: [frontend/architecture/frontend-ui-review]
---

# Frontend UI implementation

Use the [design system](../../../docs/design-system/README.md) for visual decisions and [shared UI](../../../frontend/src/shared/ui/) for runtime behavior. [Dependencies](../../../frontend/package.json) include `@ui-sdk/react` and Radix Slot. The Astryx CLI remains separate tooling from [ADR 0006](../../../docs/adr/0006-frontend-foundation-from-reference-design-system.md).

## Development workflow

1. Find existing consumers with `fe-show`. Reuse shared controls and composites. Keep screen-specific logic in its feature.
2. For ui-sdk, follow its skill if installed and consult the `llms.txt` inside the installed package’s docs directory. For a new component also check `core.md` and `rendering.md` there against the installed version.
3. Keep the Tailwind baseline shrink-only. After removing violations, when authorized, run `npm run check:tailwind -- --update-baseline` in `frontend/` and include the reduced baseline. Use [Light Cyan tokens](../../../frontend/src/styles/tokens.css) and their [Tailwind mappings](../../../frontend/src/styles/theme.css). Review the six desktop sections, tablet rail and mobile cards at /__ui against [Light Cyan](../../../docs/design-system/light-cyan.md). The root uses light mode even when the browser prefers dark. The old saved preference is ignored. Do not add per-route theme selectors or CSS that restyles a shared control from outside. Preserve branding, localized copy, routes and behavior. Document gaps before adding a fallback and remove it once accessible coverage is equivalent.
4. Follow [UI review](frontend-ui-review.md). Use curriculum management for representative tables, forms and confirmations. Cover loading, empty states, focus, portals, phone layouts and CSS layer interactions. Record pending checks explicitly.
