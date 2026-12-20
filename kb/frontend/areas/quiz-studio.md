---
kind: fe-area
area: quiz-studio
routes: ["/quizzes/create", "/quizzes/:id/edit"]
backend_areas: [quizzes, websockets]
exemplar: frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx
target: "features/quiz-studio (draft, AI draft, publish) with one publish validator"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

Creating and editing quiz drafts (metadata, subject and primary topic, tags, questions of all six types, answers), AI draft generation, and publishing a draft to its published copy. Read the [draft and publish pattern](../../patterns/draft-publish.md) before changing publish or versioning.

## Layout

- Routes: `CreateQuizPage`, `EditQuizPage` in `frontend/src/features/quiz-studio/lazy.ts`; both are named exports of `frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx`.
- `frontend/src/features/quiz-studio/containers/ai-draft-dialog.container.tsx`: `FormDialog` that calls `POST quizzes/generate-draft` and fills the form.
- The container owns the form, saving and layout; `hooks/use-draft-autosave`, `use-publish-flow`, `use-draft-management`, `use-studio-draft-state` and `use-publish-checklist` hold the rest, and the `studio-*` containers and views render the parts.
- `question-editor.container.tsx` (memoized): one question card with the per-type answer editor; `question-advanced-options.container.tsx` is its settings panel.
- Schema: `frontend/src/features/quiz-studio/configurations/quiz-studio.schema.ts`; copy in `messages.const.ts`.
- AI generation starts with the editor selection; the server resolves the subject hierarchy and topic. A failed generation leaves the editor intact, and a partial one reports the missing count.
- Mapper: `frontend/src/features/quiz-studio/mappers/quiz-studio-form.mapper.ts` converts draft ⇄ form values ⇄ `SaveQuizDraftRequest` (stage as a number, `orderIndex` from row position, `gradingConfig` JSON that keeps keys the studio does not edit) and AI drafts into form values.
- API: `frontend/src/features/quiz-studio/api/quiz-studio.api.ts` covers draft reads and writes, discard, publish validation and tracking, AI generation, images and library actions.

## Data and state

Choice and true/false questions start unmarked. Publishing requires an answer key.

- Keys: `frontend/src/features/quiz-studio/hooks/quiz-studio.keys.ts` (`quizStudioKeys.draft(id)`). Save marks the draft stale without a background refetch. Final publish success refreshes the draft version, library, quiz lists and detail. A queued publish still needs tracking confirmation.
- Autosave waits 900 ms. Preserve edits during pending saves and resend with the returned version. Refresh Library and quiz lists on studio unmount.
- Only the checklist and question list watch the whole form; autosave uses `form.watch(callback)`. A test counts container renders per keystroke. Draft re-reads go through `fetchFreshDraft`. Preview uses local responses and the shared answer input. Closing clears those responses.
- Archive and discard require a saved draft and confirmation. Discard reloads the restored draft before editing resumes. A failed reload leaves the stale-draft warning visible.
- react-hook-form + zod; `useUnsavedChanges` guards a dirty form. Saves send `expectedDraftVersion`; a 409 shows the stale-draft banner with Reload.
- Publish: a final status (`Succeeded` or `Failed`) ends at once; otherwise `usePublishFlow` waits for `QuizPublishSucceeded`/`QuizPublishFailed` and polls the tracking every 3 s up to 120 s.
- Publish: after the client checks pass and the draft is saved, `GET quizzes/{id}/publish-validation` runs as a dry run; it adds the reference checks (inactive subject, grade, curriculum or topic, marked `isBroken`) the client cannot see.
- Publish errors: client checks and the backend's `errors[]` (`{questionIndex, field, message, isBroken}`) render in one checklist grouped by question; each item focuses its field. The backend's answer is final.

## Routes and access

Both routes sit under `RequireAuth` + `AppLayout`. Editing a quiz the user does not own is refused by the backend (404 for private quizzes), and the page shows `LoadError`.

## Hazards

- `validateForPublish` mirrors `Question.FindProblems` and the per-type validators word for word; change both together. The subject picker is `SubjectPickerContainer` from `@/features/curriculum`.
- One validator per rule set: publish rules live only in `validateForPublish`; do not add checks in the container or the view.
- Upload and delete functions for thumbnails and question images exist in the API module but no screen calls them yet.
- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.

## Read next

- [Backend draft/publish pattern](../../patterns/draft-publish.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
- [Realtime subscription pattern](../patterns/realtime-subscription.md)

### Grade shortcut
The grade shortcut requests focus on the grade selector. If disabled during loading, the settings title holds focus until the selector becomes available. Moving focus elsewhere cancels the transfer.
