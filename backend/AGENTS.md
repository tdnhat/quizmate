# QuizMate backend rules

Read the [backend development guide](../docs/backend-development.md) for examples and the [refactor plan](../docs/backend-refactor-plan.md) when working on a refactor phase.

- Target `net8.0`. Find the closest example on the current branch. Use the CQRS layout for features covered by the approved migration phase and keep neighbouring legacy endpoints in their current style.
- Keep authorization at the entry point and enforce resource access in the use case, including owner, admin or session host checks where applicable. Take the caller's identity from the authenticated context.
- Give each migrated command one owner for persistence. When a use case requires several related writes, commit them in one transaction. Emit notifications reporting a persisted change only after the commit succeeds.
- Preserve existing integration assertions during structural work. Tests named `*_KnownIssue` and `*_KnownGap` record the current behaviour. Update those expectations with the change that resolves the issue.
- Add migrations to the existing EF history. Check the startup and deployment path on the current branch because the refactor moves production migration execution to a CI bundle.
