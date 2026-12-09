using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId) : ICommand<CreateQuizSessionResponse>;

    /// <summary>Allows repeated closes without broadcasting standings.</summary>
    public record EndQuizSessionCommand(int SessionId) : ICommand;

    public record StartQuizSessionCommand(int SessionId) : ICommand;

    /// <summary>Completes the session when the host moves past the last question.</summary>
    public record NextQuestionCommand(int SessionId) : ICommand;

    /// <summary>Rejects completed sessions and broadcasts the final standings on success.</summary>
    public record EndLiveQuizSessionCommand(int SessionId) : ICommand;

    internal sealed class CreateQuizSessionCommandHandler : ICommandHandler<CreateQuizSessionCommand, CreateQuizSessionResponse>
    {
        private readonly IQuizSessionCommandService _service;

        public CreateQuizSessionCommandHandler(IQuizSessionCommandService service)
        {
            _service = service;
        }

        public Task<CreateQuizSessionResponse> HandleAsync(CreateQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.QuizId, cancellationToken);
    }

    internal sealed class EndQuizSessionCommandHandler : ICommandHandler<EndQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _service;

        public EndQuizSessionCommandHandler(IQuizSessionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(EndQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _service.EndAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class StartQuizSessionCommandHandler : ICommandHandler<StartQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _service;

        public StartQuizSessionCommandHandler(IQuizSessionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(StartQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _service.StartAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class NextQuestionCommandHandler : ICommandHandler<NextQuestionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _service;

        public NextQuestionCommandHandler(IQuizSessionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(NextQuestionCommand command, CancellationToken cancellationToken)
        {
            await _service.NextQuestionAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class EndLiveQuizSessionCommandHandler : ICommandHandler<EndLiveQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionCommandService _service;

        public EndLiveQuizSessionCommandHandler(IQuizSessionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(EndLiveQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _service.EndLiveAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }
}
