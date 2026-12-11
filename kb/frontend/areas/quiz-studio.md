---
kind: fe-area
area: quiz-studio
routes: ["/quizzes/create", "/quizzes/:id/edit"]
backend_areas: [quizzes]
exemplar: frontend/src/features/quizzes/services/quizPublisher.ts
target: "features/quiz-studio (draft, AI draft, publish) — Frontend V2 plan §3.3, §6"
owner: frontend
status: as-built
updated: 2026-12-11
---

## Owns

Creating and editing quiz drafts (metadata, questions, answers, images), AI draft generation, autosave, and publishing a draft to its published copy.

## Layout

- `frontend/src/pages/home/quizzes/CreateQuizPage.tsx` and `EditQuizPage.tsx` render `QuizStudioLayout` in `create` or `edit` mode.
- `frontend/src/features/quizzes/components/quiz-studio/useQuizStudio.ts` (609 lines): studio state, validation, autosave timer, `saveQuizDraft` (`POST quizzes/drafts` or `PUT quizzes/{id}/draft`), uploads, publish.
- `QuizStudioLayout.tsx`, `QuestionSidebar.tsx`, `QuestionEditorCanvas.tsx`, `QuizSettingsDrawer.tsx` in the same folder.
- `frontend/src/features/quizzes/components/quiz-form/AIQuizDialog.tsx`: calls `POST quizzes/generate-draft` directly with `api`.
- `frontend/src/features/quizzes/services/quizPublisher.ts`: `publishQuiz(id, draftVersion)` handles 200/202, waits for realtime code 300/301, falls back to polling `publish-trackings`, and turns `errors[]` into `QuizPublishFailure`.
- Legacy: `contexts/QuizFormContext.tsx` and `quiz-form/*` steps, still used by the navbar's create dialog (`CreateQuizForm`), which only collects initial values and navigates to `/quizzes/create`.

## Data and state

Plain `useState` in `useQuizStudio`, not react-hook-form; validation errors surface as toasts. Publish sends `draftVersion`; a 409 means the draft changed meanwhile.

## Routes and access

Signed-in only; editing someone else's quiz is refused by the backend (404 for private quizzes).

## Hazards

- The axios 10 s timeout cuts AI generation short (backend allows 30 s) and 429 is not handled.
- Replaced images are never deleted (`DELETE quizzes/thumbnails/{publicId}` has no caller).
- `MultiStepQuizForm.tsx` is unused; delete it with `QuizFormContext` once the navbar dialog stops needing it.
- Read the [draft/publish skill](../../../skills/quizmate-draft-publish/SKILL.md) before changing publish or versioning.

## V2 target

Own feature folder; containers and views instead of the 609-line hook; form validation shown on fields; keep the publish and autosave logic (plan §2 "Keep").

## Read next

- [Backend draft/publish pattern](../../patterns/draft-publish.md)
- [API errors and feedback pattern](../patterns/api-errors-and-feedback.md)
