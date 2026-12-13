---
kind: fe-area
area: quiz-studio
routes: ["/quizzes/create", "/quizzes/:id/edit"]
backend_areas: [quizzes, websockets]
exemplar: frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx
target: "features/quiz-studio (draft, AI draft, publish) with one publish validator — Frontend V2 plan §12 rule 18, §13 Phase 11"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Creating and editing quiz drafts (metadata, subject and primary topic, tags, questions of all six types, answers), AI draft generation, and publishing a draft to its published copy. Read the [draft/publish skill](../../../skills/quizmate-draft-publish/SKILL.md) before changing publish or versioning.

## Layout

- Routes: `CreateQuizPage`, `EditQuizPage` in `frontend/src/features/quiz-studio/lazy.ts`; both are named exports of `frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx`.
- `frontend/src/features/quiz-studio/containers/ai-draft-dialog.container.tsx`: `FormDialog` that calls `POST quizzes/generate-draft` and fills the form.
- `frontend/src/features/quiz-studio/containers/question-editor.container.tsx`: one question card with the per-type answer editor (choice, true/false, fill-in-the-blank accepted answers, matching pairs, ordering rows) and grading options.
- Schema: `frontend/src/features/quiz-studio/configurations/quiz-studio.schema.ts`; copy in `messages.const.ts`.
- AI generation starts with the editor selection. The server resolves the active subject hierarchy and visible topic. The mapper prefers returned grade and curriculum IDs and falls back to the dialog selection on older servers. A failed generation leaves the editor intact.
- Mapper: `frontend/src/features/quiz-studio/mappers/quiz-studio-form.mapper.ts` converts draft ⇄ form values ⇄ `SaveQuizDraftRequest` (stage as a number, `orderIndex` from row position, `gradingConfig` JSON that keeps keys the studio does not edit) and AI drafts into form values.
- API: `frontend/src/features/quiz-studio/api/quiz-studio.api.ts` (`quizStudioApi`) calls `Quiz.GetQuizForEdit`, `CreateDraft`, `UpdateDraft`, `PublishQuiz`, `ValidatePublish`, `GetPublishStatus`, `GenerateAiQuiz` (own longer timeout), the image upload and delete operations, and the lifecycle operations library uses (`ArchiveQuiz`, `ReactivateQuiz`, `DuplicateQuiz`, `UpdateQuizVisibility`, `DeleteQuiz`).
- Phase 11 adds `utils/validate-for-publish.utility.ts` (one pure `validateForPublish`), `utils/poll-publish-tracking.utility.ts`, and `views/publish-checklist.view.tsx` inside the feature folder.

## Data and state

- Keys: `frontend/src/features/quiz-studio/hooks/quiz-studio.keys.ts` (`quizStudioKeys.draft(id)`). Save and publish mutations in `quiz-studio.queries.ts` invalidate the draft and `libraryKeys.all`.
- The form is react-hook-form + zod; `useUnsavedChanges` warns before leaving a dirty form. Saving sends the current `draftVersion`; a 409 shows the stale-draft banner with a Reload action.
- Publish: a response with a final status (`Succeeded` or `Failed`) ends at once; otherwise it carries a tracking id. The container listens with `useRealtime(WebSocketAction.QuizPublish, [QuizPublishSucceeded (300), QuizPublishFailed (301)])` after `realtimeClient.connect`, and polls the tracking every 3 s up to 120 s in case the push is missed.
- Publish: after the client checks pass and the draft is saved, `GET quizzes/{id}/publish-validation` runs as a dry run; it adds the reference checks (inactive subject, grade, curriculum or topic, marked `isBroken`) the client cannot see.
- Publish errors: client checks and the backend's `errors[]` (`{questionIndex, field, message, isBroken}`) render in one checklist grouped by question; each item focuses its field. The backend's answer is final.

## Routes and access

Both routes sit under `RequireAuth` + `AppLayout`. Editing a quiz the user does not own is refused by the backend (404 for private quizzes), and the page shows `LoadError`.

## Hazards

- `quiz-studio.container.tsx` still owns the details form, publish and realtime; the question card lives in `question-editor.container.tsx`. Split views out before adding behaviour.
- `validateForPublish` mirrors `Question.FindProblems` and the per-type validators word for word; change both together. The subject picker is `SubjectPickerContainer` from `@/features/curriculum`.
- One validator per rule set (plan §12 rule 18): publish rules live only in `validateForPublish`; do not add checks in the container or the view.
- Upload and delete functions for thumbnails and question images exist in the API module but no screen calls them yet.
- **Feature cycle** with library: quiz-studio imports `libraryKeys`, library imports `quizStudioApi`.

## V2 target

Phase 11: publish checklist, polling with timeout, and no silent publish failures (plan §13 Phase 11, §13.1). Later: split the container into views.

## Read next

- [Backend draft/publish pattern](../../patterns/draft-publish.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
- [Realtime subscription pattern](../patterns/realtime-subscription.md)
