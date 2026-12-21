---
kind: fe-area
area: quiz-studio
routes: ["/studio", "/studio/quizzes/:id", "/quizzes/create", "/quizzes/:id/edit"]
backend_areas: [quizzes, websockets]
exemplar: frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx
target: "features/quiz-studio (draft, AI draft, publish) with one publish validator"
owner: frontend
status: as-built
updated: 2026-12-20
---

## Owns

Studio uses SegmentedControl, touch reorder menus and a public checkbox in the header. Ordering supports drag, keyboard and row menus. Read the [draft and publish pattern](../../patterns/draft-publish.md) before changing publish or versioning.

## Layout

- Routes: `CreateQuizPage`, `EditQuizPage` via `quiz-studio/lazy.ts`.
- `frontend/src/features/quiz-studio/containers/ai-draft-dialog.container.tsx`: `FormDialog` calling `POST quizzes/generate-draft`.
- Container owns form, saving and layout; hooks `use-draft-autosave`, `use-publish-flow`, `use-draft-management`, `use-studio-draft-state` and `use-publish-checklist` hold state; `studio-*` modules render parts.
- `question-editor.container.tsx` (memoized): question card and per-type editor; `question-advanced-options.container.tsx`: settings panel.
- Schema: `quiz-studio.schema.ts`; copy: `messages.const.ts`.
- AI generation uses the editor selection; server resolves hierarchy and topic. Failed runs preserve the editor; partial runs report missing count.
- Mapper: `quiz-studio-form.mapper.ts` converts draft ⇄ form values ⇄ `SaveQuizDraftRequest` (numeric stage, row `orderIndex`, preserving unknown `gradingConfig` keys) and AI drafts.
- API: `quiz-studio.api.ts` covers drafts, discard, publish validation/tracking, AI generation, images and library actions.

Authenticated focus layout with legacy aliases. Confirm deletion in either view. Undo restores successive deletions newest first within five seconds of the last action. Copies reset IDs and keys. Reorder via grip, Alt+arrows or mobile menu. Matching moves whole pairs.

## Data and state

Choice and true/false start unmarked and require keys to publish. Partial-credit examples remain visible before enabling scoring.

- Keys: `frontend/src/features/quiz-studio/hooks/quiz-studio.keys.ts` (`quizStudioKeys.draft(id)`). Save marks the draft stale without a background refetch. Final publish success refreshes the draft version, library, quiz lists and detail. A queued publish still needs tracking confirmation.
- Autosave waits 900 ms. Preserve edits during pending saves and resend with the returned version. Refresh Library and quiz lists on studio unmount.
- Only checklist and question list watch all fields; autosave uses `form.watch(callback)`. Draft re-reads go through `fetchFreshDraft`. Preview clears local responses on close.
- Archive and discard require a saved draft and confirmation. Discard reloads the restored draft before editing resumes. A failed reload leaves the stale-draft warning visible.
- react-hook-form + zod; `useUnsavedChanges` guards a dirty form. Saves send `expectedDraftVersion`; 409 prompts confirmation before reload replaces local edits.
- Publish: a final status (`Succeeded` or `Failed`) ends at once; otherwise `usePublishFlow` waits for `QuizPublishSucceeded`/`QuizPublishFailed` and polls the tracking every 3 s up to 120 s.
- Publish: after the client checks pass and the draft is saved, `GET quizzes/{id}/publish-validation` runs as a dry run; it adds the reference checks (inactive subject, grade, curriculum or topic, marked `isBroken`) the client cannot see.
- Checklist combines schema, publishing and server errors. Publish focuses the first error. A failed save replaces readiness with retry. Matching groups missing sides.
- Empty `FillInTheBlank` questions emit one accepted-answer error (`answers.0.text`) on client and server. Leaving `FillInTheBlank` with data emits `toMatching`/`toOrdering`/`toChoice` instead of `flags`.

## Routes and access

Both routes sit under `RequireAuth` + `AppLayout`. Editing a quiz the user does not own is refused by the backend (404 for private quizzes), and the page shows `LoadError`.

## Hazards

- `validateForPublish` mirrors `Question.FindProblems` and the per-type validators word for word; change both together. The subject picker is `SubjectPickerContainer` from `@/features/curriculum`.
- One validator per rule set: publish rules live only in `validateForPublish`; do not add checks in the container or the view.
- Upload and delete functions for thumbnails and question images exist in the API module but no screen calls them yet.
- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.

### Grade shortcut

Focus moves from the settings heading to the loaded grade selector unless the user moves it first.

## Read next

- [Backend draft/publish pattern](../../patterns/draft-publish.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
- [Realtime subscription pattern](../patterns/realtime-subscription.md)
