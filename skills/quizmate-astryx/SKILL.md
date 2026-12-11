---
name: quizmate-astryx
description: Use Astryx in QuizMate Frontend V2, assess Astryx components, or migrate React screens and shared UI from shadcn/ui. Apply when working on the Astryx foundation or a migration task.
---

# QuizMate Astryx

Read the [frontend design system workflow](../../kb/architecture/frontend-design-system.md) and inspect `frontend/package.json` to see which migration phase is in place.

- Use the pinned CLI from the repo root. `npm --prefix frontend run astryx -- docs getting-started` works during planning. Before Core is installed in the app, component lookup uses the CLI's release cache.
- Before replacing a primitive, trace its consumers and compare the installed Astryx component's props, focus behaviour, and form binding against those callers. Keep the QuizMate composite API where it already expresses the feature's behaviour.
- Keep theme work in the V2 UI foundation. During screen migration, use the foundation's semantic tokens and preserve the existing screen structure and user flow as the baseline.
- Review affected screens using the [UI review workflow](../../kb/architecture/frontend-ui-review.md). Follow the repository rule for builds and project tests.
