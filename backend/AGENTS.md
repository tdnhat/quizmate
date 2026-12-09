# QuizMate backend rules

New features follow the [architecture standard](../docs/architecture/architecture-overview.md) and its [feature development guide](../docs/architecture/feature-development-guide.md). Read the [backend development guide](../docs/backend-development.md) for examples from existing features and the [refactoring guidelines](../docs/architecture/refactoring-guidelines.md) when migrating one.

- Target `net8.0`. Build new features in the feature-folder layout of Quiz Reviews. Keep neighbouring legacy endpoints in their current style until their feature is migrated.
- Keep authorization at the entry point and enforce resource access in the use case, including owner, admin or session host checks where applicable. Take the caller's identity from the authenticated context.
- Give each migrated command one owner for persistence. When a use case requires several related writes, commit them in one transaction. Emit notifications reporting a persisted change only after the commit succeeds.
- Preserve existing integration assertions during structural work. Tests named `*_KnownIssue` and `*_KnownGap` record the current behaviour. Update those expectations with the change that resolves the issue.
- Add migrations to the existing EF history. Check the startup and deployment path on the current branch because the refactor moves production migration execution to a CI bundle.
