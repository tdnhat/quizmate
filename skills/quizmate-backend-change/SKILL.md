---
name: quizmate-backend-change
description: Implement or review a QuizMate backend change that affects an HTTP or SignalR use case, persistence, or a frontend contract. Use during feature migration and when adding endpoints to features that already use CQRS.
---

# QuizMate backend change

1. From the repository root, read `backend/AGENTS.md` and the relevant section of `docs/backend-development.md`. For refactor work, find the approved phase in `docs/backend-refactor-plan.md` and check which parts already exist on the current branch.
2. Trace the endpoint or hub method through authentication, the current data access path, the React caller and the closest integration tests. Record the affected contract and side effects before changing them.
3. Apply the pattern appropriate to that feature. For a migrated use case, keep the transport thin, enforce resource access in the use case and give the command ownership of the commit. Use the existing DTO and an EF-translatable projection for a read where appropriate. Keep unrelated features outside the diff.
4. Review the diff against the contract and the relevant integration assertions. Include a persistence or notification failure case when the task changes the commit boundary. In the handoff, identify intentional contract changes and report which validation actually ran.
