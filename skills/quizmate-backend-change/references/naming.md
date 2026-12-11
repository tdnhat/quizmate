# Backend naming conventions

Use the business operation as the common name across the layers. Carry the resource and any selector that changes what the operation reads or writes. For example, `GetResultById` and `GetMyResults` distinguish a lookup from the current user's list. Inside `ResultQueryService`, that resource is already clear, so `GetByIdAsync` and `ListMineAsync` are enough.

## Name an operation across layers

| Symbol | Convention | Example for new code |
| --- | --- | --- |
| Command | `<Verb><Resource>Command` with a business verb | `RenameQuizCommand` |
| Query | `Get<Resource><Qualifier>Query` with the qualifier that identifies the read | `GetResultByIdQuery` |
| Handler | Match the record name and append `Handler` | `RenameQuizCommandHandler`, `GetResultByIdQueryHandler` |
| Request and response | Use `<Operation>Request` and `<Operation>Response` when the API needs its own contract | `RenameQuizRequest`, `GetResultByIdResponse` |
| Service method | Use the business verb and add `Async` for asynchronous I/O | `QuizCommandService.RenameAsync`, `ResultQueryService.GetByIdAsync` |
| Domain method | Name the state change in business terms | `Rename`, `RecordCompletion` |
| Integration test | `<Operation>_<Condition>_<ExpectedResult>` | `GetById_OtherUser_ReturnsForbidden` |

- Group records and handlers in `<Feature>Commands.cs` and `<Feature>Queries.cs` under `<Area>/Commands/<Feature>/` and `<Area>/Queries/<Feature>/`, with `<Feature>CommandService.cs` and `<Feature>QueryService.cs` beside them, as in Quiz Reviews (see [layering](../../../kb/architecture/layering.md) and [architecture decisions](../../../kb/architecture/decisions.md)). Match the surrounding controller's action style and keep the established route and SignalR names.
- Use the repository's `HandleAsync`, `SendAsync` and `QueryAsync` APIs. Name every new handler after its message (`<Message>Handler`, so `GetResultByIdQueryHandler`). Legacy handlers such as `GetResultByIdHandler` keep their names during behavioural edits and are renamed when their feature moves.
- Use the `Response` suffix for frontend response types, including items returned directly in lists and paged results, and the `Request` suffix for request bodies. Reuse the response type when operations return the same shape. Put new contracts in `QuizMate.Contracts/<Feature>/Requests` and `Responses`.
- Distinguish IDs by role when several appear together, such as `resultId`, `callerId` and `ownerId`. Use `id` where the surrounding method already identifies the resource. Use `request`, `command`, `query` and `cancellationToken` where they match the actual parameter type.
- Name injected repository fields `I<Name>Repository _<name>Repo;` and constructor parameters `<name>Repo`.
- Name injected service fields `I<Name> _<name>;` and constructor parameters `<name>`, keeping the full descriptive name and verb suffix (e.g., `IQuizPermissionChecker _quizPermissionChecker`, `IQuizCommandService _quizCommandService`). Never shorten to bare nouns (`_quizPermissions`, `_connections`, `_jobs`) or generic names (`_service`, `_db`, `_s3`).
- Name shared services `<Resource><VerbSuffix>` using familiar suffixes (`Provider`, `Enricher`, `Remover`, `Executor`, `Handler`, `Checker`, `Cloner`, `Manager`, `Cleaner`). Avoid inventing new rare verb suffixes or `*Helper` / `*Util` classes.
- Omit redundant `///` XML doc comments and trivial `//` comments; keep only concise `//` "why" comments for non-obvious invariants, concurrency/locking, EF translation, or raw SQL rationale.
- Use a purpose prefix for new branches, such as `feat/`, `fix/` or `chore/`, followed by a short description.

## Distinguish similar operations

| Name | Use it for | Example from Phase 3 |
| --- | --- | --- |
| `Find…Async` | A lookup that can return null. Include the lookup key in the name when the repository offers several. | `FindByIdAsync`, `FindByJoinCodeAsync` |
| `Get…Async` in a use case | A read with an explicit outcome for missing or inaccessible data. | `GetByJoinCodeAsync` returns not found for an unknown code and checks whether the session accepts players. |
| `List…Async` | A collection read. Name the scope when it matters to the caller. | `ListMineAsync`, `ListByHostAsync` |
| `GetForUpdateAsync` | A tracked entity load for a subsequent mutation. | `QuizSessionRepository.GetForUpdateAsync` |
| `Is…` / `Has…` / `Exists…` | A predicate or existence check. | `IsSavedAsync`, `HasAnsweredAsync` |

- Name differences in behaviour even when two endpoints act on the same resource. `EndQuizSessionCommand` allows an already completed session over REST. `EndLiveQuizSessionCommand` rejects it and returns the data the hub broadcasts. Use `Toggle` for an operation that inverts the current state, as in `ToggleSavedQuizCommand`.
- Use the operation name and `Result` for a command outcome consumed by the host, such as `NextQuestionResult`. Use the established DTO or event name for the serialized payload. Keep internal names and SignalR event strings independently stable where callers depend on them.

## Name identifiers by what they identify

Use `QuizId`, `SessionId`, `UserId`, `QuestionId` and `AnswerId` for entity keys in records and contracts. Keep `JoinCode`, `Slug` and `ConnectionId` for their respective string identifiers. When moving entity keys to `int`, preserve these semantic names. Use a nullable entity ID for an unsaved item in an update request and a separate local form key for UI identity.
