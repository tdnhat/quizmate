---
kind: pattern
name: command-endpoint
applies_to: [all]
exemplar: [backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommands.cs, backend/QuizMate.Application/Quizzes/Commands/QuizReviews/QuizReviewCommandService.cs, backend/QuizMate.Api/Controllers/QuizReviewController.cs]
architecture: architecture/cqrs.md
related: [patterns/query-endpoint, patterns/transaction-boundary, patterns/permission-check, patterns/integration-test]
owner: backend team
status: current
updated: 2026-12-10
---

## When

Adding or refactoring a state-changing HTTP endpoint (create, update, delete, publish, state transition).

## Exemplar

`SubmitQuizReviewCommand` and `QuizReviewCommandService.SubmitAsync`: the canonical CRUD command flow with access checks, domain invariants, `ux_` conflict handling, and `201 Created`.

## Steps

1. Add request DTO in `backend/QuizMate.Contracts/<Feature>/Requests/<Verb><Resource>Request.cs` (`sealed class` with DataAnnotations, no logic). Add a response DTO under `Responses/` only if the command returns structured data beyond an `int` ID.
2. In `backend/QuizMate.Application/<Area>/Commands/<Feature>/<Feature>Commands.cs`, declare `public record <Verb><Resource>Command(...) : ICommand<TResponse>;` (or `: ICommand` when returning nothing) and `<Message>Handler : ICommandHandler<..., ...>` forwarding to one method on `I<Feature>CommandService`.
3. Define `internal interface I<Feature>CommandService : IFeatureService` beside `<Feature>CommandService.cs`. Do not register manually; `AddApplication()` scans `IFeatureService`.
4. Inside `<Feature>CommandService`, enforce rules in order: **404** (existence/parent visibility), **403** (ownership/eligibility), **409** (uniqueness/state conflict). Mutate through entity behaviour methods and commit once via `IUnitOfWork.SaveChangesAsync(cancellationToken)`.
5. In `backend/QuizMate.Api/Controllers/<Resource>Controller.cs`, inject only `ICommandDispatcher` and `IQueryDispatcher`, apply `[Authorize]` / `[Authorize(Roles = RoleNames.Admin)]`, and return `CreatedAtAction` / `CreatedAtRoute` (`201`), `AcceptedAtRoute` (`202`), `NoContent()` (`204`), or the typed result (`200`).
6. Add `Happy`, `Failure`, and `Validation` cases in `backend/QuizMate.IntegrationTests/Tests/<Resource>Tests.cs`.

## Checks

- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `python3 tools/kb.py generate && python3 tools/kb.py check`
- `LayerTests` and `ReferenceLayoutTests` (when tests are requested)

## Gotchas

- Never catch exceptions in Application to translate them; let `UnitOfWorkBase` map `ux_` violations to `409` and `ApiExceptionHandler` map domain exceptions.
- Use `TimeProvider.GetUtcNow().UtcDateTime` for timestamps and `FileUpload` (converted via `ToFileUpload()` in the controller) instead of `IFormFile`.

## Related

`patterns/query-endpoint`, `patterns/transaction-boundary`, `patterns/permission-check`, `patterns/errors-and-status-codes`.
