---
kind: area
area: ai-chat
route_prefix: api/ai-conversations
style: cqrs
test_project: backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj
exemplar: backend/QuizMate.Application/AiChat/Commands/AiConversations/AiConversationCommandService.cs
owner: backend team
status: current
updated: 2026-12-22
---

## Owns

`AiConversationController` (`api/ai-conversations`) owns persisted multi-turn AI chat conversations, SSE streaming message generation, and `StudioCopilot` proposal application/dismissal.

## Layout and features

- **Domain (`backend/QuizMate.Domain/AiChat/`):** `AiConversation` (aggregate root enforcing mode-link rules, title/content limits, archived lock, and message/proposal transitions), `AiMessage` (`ProposalJson`, `ProposalStatus`), and `IAiConversationRepository`. Enums live in `backend/QuizMate.Domain/Enums/AiChatEnums.cs`.
- **Application (`backend/QuizMate.Application/AiChat/`):**
  - `IAiChatRuntime` (`AiChatModels`, `AiChatExceptions`, `AiChatStreamEvent`) — provider-agnostic abstraction with no `Microsoft.Extensions.AI` types.
  - `Commands/AiConversations/` — create, rename, archive conversations.
  - `Queries/AiConversations/` — list and read owned conversations (no `IUnitOfWork`).
  - `Commands/AiMessages/` — `SendAiMessageService` (2-phase `PrepareAsync` -> `StreamAsync`).
  - `Commands/AiProposals/` — `AiProposalCommandService` (atomic apply/dismiss respecting `expectedDraftVersion`).
  - `Context/AiContextAssembler.cs` — injects curriculum, `Topic.Description`, `ParentTopic`/`SubTopics`, existing draft questions, `SourceText`, `StudentTopicMastery`, released `Result`, and `MistakeEntry`.
  - `Services/AiProposalValidator.cs` — validates all 6 `QuestionType`s via `QuizQuestionDraftValidator`.
  - `Services/StudyTutorContextGuard.cs` — blocks unauthorized or unreleased Exam-mode `Result`/`MistakeEntry` access.
- **Infrastructure (`backend/QuizMate.Infrastructure/AiChat/`):** `AiChatSettings`, `AiChatConcurrencyGate`, `MockChatClient`, `AiChatClientFactory` (`Disabled` / `Mock` / `Ollama` / `OpenAiCompatible` + OpenTelemetry `QuizMate.AiChat`), and `AiChatRuntime` (concurrency cap, linked timeout, cancellation, primary-to-fallback).
- **Contracts:** `backend/QuizMate.Contracts/AiChat/{Requests,Responses}/`.

## Persistence

Tables: `ai_conversation`, `ai_message` (`backend/QuizMate.Infrastructure/Data/Configurations/AiChat/`).

- `ai_conversation`: `pk_ai_conversation`, `ck_ai_conversation_mode`, `Restrict` on `user_id`, `SetNull` on `quiz_id`, `topic_id`, `result_id`, and `mistake_entry_id`.
- `ai_message`: `pk_ai_message`, `proposal_json` (`jsonb`), `ck_ai_message_role`, `ck_ai_message_proposal_status`, `Cascade` on `conversation_id`.
- Migration: `backend/QuizMate.Infrastructure/Migrations/20261222070602_AddAiChatConversations.cs`.

## Streaming and proposal re-ask

- `POST /api/ai-conversations/{id:int}/messages` runs `PrepareAsync` before writing SSE headers so `400`/`404`/`409`/`429`/`503` return standard `ProblemDetails`.
- Streaming writes `text/event-stream; charset=utf-8` with `Cache-Control: no-cache` and `X-Accel-Buffering: no`. Event names and `data.type` values are `delta`, `proposal`, `done`, `error`.
- When `RequestProposal` is true on `StudioCopilot`, `SendAiMessageService` validates structured output via `AiProposalValidator` and runs up to `MaxReaskAttempts` repair loops within the shared timeout. Cancelled or failed streams do not persist partial assistant messages.
- Rate limit uses `RateLimitPolicy.AiChatMessage` (`RateLimits:AiChatMessage`, default 60/hour).

## Permissions and Exam-mode guard

- Every conversation read, rename, archive, message send, apply, and dismiss is scoped to `CurrentUser.Id`; other users receive `404`.
- `StudioCopilot` with `QuizId` requires authoring management rights via `IQuizPermissionChecker.EnsureCanManage(quiz)`. Applying a proposal checks `QuizDraftVersion.EnsureCurrent` (`409 Conflict` leaves the proposal `Pending` and the draft untouched).
- `StudyTutor` runs `StudyTutorContextGuard.EnsureCanAccessAsync` in both `CreateAsync` and `PrepareAsync` (before prompt assembly or any LLM call), enforcing ownership, `Assignment.AreAnswersRevealed`, solo `ExamSettings.RevealAnswers`, and `IUnrevealedExamProvider.GetQuizIdsAsync`.

## Read next

- [Quizzes area](quizzes.md)
- [Analytics area](analytics.md)
- [Draft and publish pattern](../../shared/patterns/draft-publish.md)
