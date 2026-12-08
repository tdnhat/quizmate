# Backend naming conventions

Use the business operation as the common name across the layers. Carry the resource and any selector that changes what the operation reads or writes. For example, `GetResultById` and `GetMyResults` distinguish a lookup from the current user's list. Inside `ResultService`, that resource is already clear, so `GetByIdAsync` and `ListMineAsync` are enough.

## Name an operation across layers

| Symbol | Convention | Example for new code |
| --- | --- | --- |
| Command | `<Verb><Resource>Command` with a business verb | `RenameQuizCommand` |
| Query | `Get<Resource><Qualifier>Query` with the qualifier that identifies the read | `GetResultByIdQuery` |
| Handler | Match the record name and append `Handler` | `RenameQuizCommandHandler`, `GetResultByIdQueryHandler` |
| Request and response | Use `<Operation>Request` and `<Operation>Response` when the API needs its own contract | `RenameQuizRequest`, `GetResultByIdResponse` |
| Service method | Use the business verb and add `Async` for asynchronous I/O | `QuizService.RenameAsync`, `ResultService.GetByIdAsync` |
| Domain method | Name the state change in business terms | `Rename`, `RecordCompletion` |
| Integration test | `<Operation>_<Condition>_<ExpectedResult>` | `GetById_OtherUser_ReturnsForbidden` |

- Group records and handlers in `<Feature>Commands.cs` and `<Feature>Queries.cs`, with `<Feature>Service.cs` alongside them. Keep the namespace aligned with the feature. Match the surrounding controller's action style and keep the established route and SignalR names.
- Use the repository's `HandleAsync`, `SendAsync` and `QueryAsync` APIs. Existing handlers such as `GetResultByIdHandler` keep their names during behavioural edits. The full `CommandHandler` and `QueryHandler` suffixes apply to newly introduced handlers.
- Reuse an existing response DTO when the operation returns the same shape. For dedicated contracts, keep types in `QuizMate.Contracts` under the feature and use the existing namespace structure. Add `Requests` and `Responses` folders when a new feature benefits from grouping multiple contracts.
- Distinguish IDs by role when several appear together, such as `resultId`, `callerId` and `ownerId`. Use `id` where the surrounding method already identifies the resource. Use `request`, `command`, `query` and `cancellationToken` where they match the actual parameter type.
- Use a purpose prefix for new branches, such as `feat/`, `fix/` or `chore/`, followed by a short description.
