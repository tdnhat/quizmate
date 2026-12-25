---
kind: area
area: question-bank
route_prefix: api/question-bank
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/QuestionBank/Commands/QuestionBank/QuestionBankCommandService.cs
owner: backend team
status: current
updated: 2026-12-15
---

## Owns

Reusable questions tagged by subject, topic and cognitive level (`QuestionBankController`, `api/question-bank`), plus the two quiz routes that consume them: `POST api/quizzes/{quizId:int}/questions/import-from-bank` and `POST api/quizzes/generate-from-matrix`. Updating an item's image or deleting the item hands the old image to the quiz image cleanup, which keeps it while a quiz or another item still uses it.

## Layout and features

- **Domain (`backend/QuizMate.Domain/QuestionBank/`):** `QuestionBankItem` and `QuestionBankAnswer`. `QuestionBankItem.ToQuestionDraft` copies an item into a quiz draft.
- **Application:** `backend/QuizMate.Application/QuestionBank/{Commands,Queries}/QuestionBank/`.
- **Contracts:** `backend/QuizMate.Contracts/QuestionBank/{Requests,Responses}/`.

## Persistence

Tables `question_bank_item` and `question_bank_answer` (`backend/QuizMate.Infrastructure/Data/Configurations/QuestionBank/`). Questions are copied on use: editing a bank item never changes quiz questions or published copies made from it.

## Jobs and realtime

None.

## Permissions

The controller requires `Teacher`/`Admin`. Owners and admins edit items; public items are readable by every teacher. Matrix generation and remedial assignments draw from public items plus the caller's own; smart practice draws from public items only.

## Run and test

No dedicated test class yet; `AnalyticsTests` creates bank items through the API.

## Hazards

- Matrix generation fails with `400` when a rule cannot be filled; it does not fall back to fewer questions.

Matrix generation returns HTTP 400 with code MatrixShortage, zero-based ruleIndex, requested and available when a rule cannot be filled. The count excludes items already picked for earlier rules.

## Read next

- [Curriculum area](curriculum.md)
- [Draft/publish pattern](../../shared/patterns/draft-publish.md)

## Scope and sampling

`QuestionBankRepository.GetScopedQuery` implements Mine (own), Public (public only) and All (own plus public, or every item for admins). The list defaults to Mine and matrix generation defaults to All. Legacy unknown scope strings retain each endpoint's default. Import and detail use All. Write permissions remain owner or admin.

`MatrixQuizCommandService` shares role, subject and topic validation with item writes through `QuestionBankValidator`. Each rule samples at most its count, excluding earlier choices. Smart practice samples public weak-topic items first and fills the remainder from the subject. Remedial assignments sample accessible items for the topic. Keep the scoped query when loading answers so a visibility change cannot expose a private item.
