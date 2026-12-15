---
name: quizmate-draft-publish
description: Change QuizMate authoring, autosave, publication tracking or runtime version selection. Use when a change could affect which revision a session, assignment or historical result sees.
---

# Preserve published history

Read `kb/patterns/draft-publish.md` and `kb/frontend/areas/quiz-studio.md`. Inspect QuizPublishExecutor, the save response and the specific runtime reader. Identify the editable ID, published ID, concurrency token and tracking ID before changing a query.

- For an existing quiz keep editable and published rows distinct. Exclude copies from authoring lists. For a new authorable resource compare a separate revision table against same-table copies using current mappings and ownership. Introduce versioning only if readers need a stable snapshot.
- On save, retain edits made after the request began. Publish with the version returned by the last completed save. Surface stale versions as conflicts and preserve unsaved edits. Keep field-level validation grouped.
- Check both inline and queued publish. Recheck the expected version inside the transaction, clone owned children with fresh keys, update the published pointer atomically and complete tracking on success or failure. Handle duplicate execution without creating a second publication. Notify after commit and allow status recovery after reconnect.
- Trace which ID each consumer actually stores. A new publication must leave previously pinned assignments, sessions, grading and history reproducible. Preserve answer visibility and release timing.

Use a regression sequence suited to the change. Publish A, start a session or assignment, edit and publish B, then resume the old activity and start a new one. Assert the old reader sees A and the new reader sees the intended revision. For changed concurrency paths include stale save, stale job or retry. Follow AGENTS.md for test authorization.
