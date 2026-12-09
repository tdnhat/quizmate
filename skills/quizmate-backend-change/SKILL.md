---
name: quizmate-backend-change
description: Implement or review a QuizMate backend change that affects an HTTP or SignalR use case, persistence, or a frontend contract. Use during feature migration and when adding endpoints to features that already use CQRS.
---

# QuizMate backend change

When adding or reviewing names, use [Backend naming conventions](references/naming.md). Start with the feature's existing vocabulary, then apply the conventions to new or explicitly renamed symbols.

1. From the repository root, read `backend/AGENTS.md`. For a new feature, follow `docs/architecture/feature-development-guide.md` and its checklist. For an existing feature, read the relevant section of `docs/backend-development.md`. For refactor work, find the approved phase in `docs/backend-refactor-plan.md` and check which parts already exist on the current branch.
2. Trace an existing endpoint from route and authorization through the request record, dispatcher registration, handler, feature service and repository to the database. Check the React caller and integration assertions for the response, permission failures, and persisted or broadcast effects.
3. For a query, apply the resource scope in the database before projecting the response. Keep EF-translatable expressions in Application. When the contract distinguishes forbidden from missing, use a separate existence check on a scoped miss so that the response data is still loaded through the scoped query.
4. For a command, check ownership and state before mutating. Let the domain express the transition and let the use case own the commit. Group dependent writes in one transaction and publish transport notifications after commit. Propagate the cancellation token through the handler and persistence calls.
5. Review the diff against the contract and the relevant integration assertions. Include a persistence or notification failure case when the task changes the commit boundary. Name any intentional contract changes and report which validation actually ran.
