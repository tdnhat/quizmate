using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId) : ICommand<CreateQuizSessionResponse>;

    /// <summary>Ends a session over REST (host only).</summary>
    public record EndQuizSessionCommand(int SessionId) : ICommand;

    /// <summary>Starts the session (host only) and pushes it to the session.</summary>
    public record StartQuizSessionCommand(int SessionId) : ICommand;

    /// <summary>Moves to the next question (host only), or completes the session after the last one, and pushes it.</summary>
    public record NextQuestionCommand(int SessionId) : ICommand;

    /// <summary>Ends a session from the live host controls, rejecting a completed session, and pushes the standings.</summary>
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
