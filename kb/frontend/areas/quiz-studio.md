---
kind: fe-area
area: quiz-studio
routes: ["/studio", "/studio/quizzes/:id", "/quizzes/create", "/quizzes/:id/edit"]
backend_areas: [quizzes, websockets]
exemplar: frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx
target: "features/quiz-studio (draft, AI draft, publish) with one publish validator"
owner: frontend
status: as-built
updated: 2026-12-23
---

## Owns

Light Cyan Studio defaults to private. Toolbar and Settings confirm visibility changes. Teachers and admins can choose bank or matrix. Deep links bypass the chooser.

New-quiz Copilot sits beside the desktop editor, below compact questions elsewhere. Type buttons start at 64rem. Copilot pauses autosave. Saved drafts use a modal. Cover removal clears the draft URL only.

At 1280px outline, composer and preview coexist. Preview uses client IDs. Focus reveals Markdown. Both highlight JS/TS. Bank editors share styles. Curriculum uses SDK selects. Exam dates are local. CSV/XML exports recheck draft access. See [draft and publish](../../patterns/draft-publish.md).

## Layout

Bank selections stay local until insertion. Filters and previews reveal the outline. Tools include templates.

- Routes: `CreateQuizPage`, `EditQuizPage`.
- `AiChatPanel` opens in StudioCopilot mode with SourceText visible.
- Hooks include `use-draft-autosave`, `use-publish-flow`, `use-draft-management`, `use-studio-draft-state` and `use-publish-checklist`. Views use `studio-*` modules.
- `question-editor.container.tsx` memoizes type editors. Settings use `question-advanced-options.container.tsx`.
- Schema `quiz-studio.schema.ts`, copy `messages.const.ts`.
- Verify proposal consent and edit preservation.
- Mapper: `quiz-studio-form.mapper.ts` converts draft ⇄ form values ⇄ `SaveQuizDraftRequest` (numeric stage, row `orderIndex`, preserving unknown `gradingConfig` keys) and AI drafts.
- API: `quiz-studio.api.ts` covers drafts, discard, publish validation/tracking, images and library actions.

Authenticated focus layout supports legacy aliases. Both views confirm deletion. Undo works newest-first for five seconds after the last action. Copies reset IDs/keys. Reorder rows or matching pairs via grip, Alt+arrows or mobile menu.

## Data and state

Only summaries truncate prompts. Invalid fields retain accessible descriptions and checklist details.

The gear explains drafts and publication. Only publish attempts enable error counts.

- Choice, fill-in and matching use dnd-kit. Tap choice grips for move/delete or use arrows. Drag/tap XYFlow ports to swap right-hand values. Reordering preserves pairs.
- Choice and true/false start unmarked and require keys to publish. Partial-credit examples remain visible before enabling scoring.
- Keys: `frontend/src/features/quiz-studio/hooks/quiz-studio.keys.ts` (`quizStudioKeys.draft(id)`). Save marks the draft stale without a background refetch. Final publish success refreshes the draft version, library, quiz lists and detail. A queued publish still needs tracking confirmation.
- Autosave waits 900 ms. Preserve edits during pending saves and resend with the returned version. Refresh Library and quiz lists on studio unmount.
- Only checklist and question list watch all fields; autosave uses `form.watch(callback)`. Draft re-reads go through `fetchFreshDraft`. Preview clears local responses on close.
- Archive and discard require a saved draft and confirmation. Discard reloads the restored draft before editing resumes. A failed reload leaves the stale-draft warning visible.
- react-hook-form + zod; `useUnsavedChanges` guards a dirty form. Saves send `expectedDraftVersion`; 409 prompts confirmation before reload replaces local edits.
- Publish: a final status (`Succeeded` or `Failed`) ends at once; otherwise `usePublishFlow` waits for `QuizPublishSucceeded`/`QuizPublishFailed` and polls the tracking every 3 s up to 120 s.
- Publish: after the client checks pass and the draft is saved, `GET quizzes/{id}/publish-validation` runs as a dry run; it adds the reference checks (inactive subject, grade, curriculum or topic, marked `isBroken`) the client cannot see.
- Checklist combines schema, publishing and server errors. Publish focuses the first error. The checklist retains all issues. After the first publish attempt the editor shows the targeted issue as the author edits or follows a checklist link. Draft save failures remain independent. Missing answers highlight one field at a time, while duplicate answers stay linked. Background save errors leave focus in place. A failed save replaces readiness with retry. Matching groups missing sides.
- Empty `FillInTheBlank` questions emit one accepted-answer error (`answers.0.text`) on client and server. Leaving `FillInTheBlank` with data emits `toMatching`/`toOrdering`/`toChoice` instead of `flags`.

## Exam authoring

- The Settings tab edits timing, attempts, visibility of results, sign-in, focus warnings and shuffling on the draft. Dates are entered in the local time zone and sent as timestamps. Cancel restores the settings captured on entry or explicit save through normal draft updates.
- Focus monitoring uses browser full screen and visibility events. It does not prevent leaving the browser.
- Authors enter optional difficulty and completion estimates. Code uses a multiline fill-in response and text comparison without execution. Section labels group the outline separately from the topic matrix. The matrix can reorder questions randomly or alternate cognitive levels. These operations change draft order. Shuffle on delivery is a separate publication rule.
- Moodle XML export includes answer keys. Ordering is exported as essay text for manual grading. Media, schedules and partial-credit settings require review after import.

## Routes and access

Both routes sit under `RequireAuth` + `AppLayout`. Editing a quiz the user does not own is refused by the backend (404 for private quizzes), and the page shows `LoadError`.

## Hazards

- `validateForPublish` mirrors `Question.FindProblems` and the per-type validators word for word; change both together. The subject picker is `SubjectPickerContainer` from `@/features/curriculum`.
- One validator per rule set: publish rules live only in `validateForPublish`; do not add checks in the container or the view.
- Upload and delete functions for thumbnails and question images exist in the API module but no screen calls them yet.
- Quiz writes use the shared cache prefix in `frontend/src/shared/api/library-key.ts`. Importing the Library barrel here would reintroduce a cycle through Studio and quiz queries.

### Grade shortcut

Focus moves from the settings heading to the loaded grade selector unless the user moves it first.

Missing question and primary topics exclude heatmap coverage.

## Read next

- [Backend draft/publish pattern](../../patterns/draft-publish.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
- [Realtime subscription pattern](../patterns/realtime-subscription.md)
