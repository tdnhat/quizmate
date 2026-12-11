---
kind: architecture
title: Frontend design system and Astryx adoption
status: proposed
owner: frontend
updated: 2026-12-11
related: [architecture/frontend-ui-review]
---

# Frontend design system and Astryx adoption

QuizMate plans to replace shadcn/ui with Astryx in [Frontend V2](../../docs/frontend-v2-plan.md). The CLI has its own [tooling package](../../frontend/tools/astryx/package.json) because it requires a newer Node.js version than the existing frontend pipelines. The current app uses React 18 and shadcn/ui. Astryx Core requires React and React DOM 19 or later, and Astryx is in beta. [Astryx setup](https://github.com/meta/astryx#getting-started)

## Development workflow

1. **Check the current surface.** Identify the screen, component, and existing consumers. Use the current component family for maintenance when the task is outside the migration scope. For V2 migration work, prefer supported Astryx components through `shared/ui` and keep that layer's QuizMate-specific composites focused on shared behaviour.
2. **Prepare the foundation.** After the Phase 2 React upgrade, pin matching Core and theme releases and install the published StyleX peer dependency. Use the neutral theme as the starting point for QuizMate's own tokens. Verify stylesheet layer order with Tailwind before adopting the reset and Core CSS. Compare legacy screens for changes caused by CSS or theme setup. [Astryx Core setup](https://github.com/meta/astryx/tree/main/packages/core#quick-start)
3. **Use versioned component documentation.** With Node.js 22.13 or later, run `npm --prefix frontend/tools/astryx ci` once from the repo root. Run `npm --prefix frontend run astryx -- docs getting-started` or `npm --prefix frontend run astryx -- docs migration/migration-setup`. For a component API, run `npm --prefix frontend run astryx -- component Button` with the component name. Before the app has Core, that command fetches the matching release into the CLI cache, which needs registry access and a writable cache directory.
4. **Validate a representative flow.** Use Category Management to check the table, form and confirmation dialogs, loading and empty states, keyboard focus, portal layering and phone layouts before wider rollout. Keep QuizMate branding, copy, routes and business behaviour. Record any UI control without a suitable Astryx equivalent and keep it as a temporary fallback until an accessible replacement covers its behaviour.
5. **Migrate and clean up.** Replace legacy consumers incrementally. Apply the [frontend UI review workflow](frontend-ui-review.md) before handoff. Remove shadcn/ui source, its generator config, and dependencies once their last consumers are gone. Check direct Radix imports independently.
