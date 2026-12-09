using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId) : ICommand<CreateQuizSessionResponse>;

    /// <summary>Ends a session over REST (host only).</summary>
    public record EndQuizSessionCommand(int SessionId) : ICommand;

    /// <summary>Starts the session (host only) and returns the quiz title.</summary>
    public record StartQuizSessionCommand(int SessionId) : ICommand<string>;

    public record NextQuestionCommand(int SessionId) : ICommand<NextQuestionResult>;

    /// <summary>Ends a session from the live host controls; rejects a completed session.</summary>
    public record EndLiveQuizSessionCommand(int SessionId) : ICommand<EndLiveSessionResult>;

    internal sealed class CreateQuizSessionHandler : ICommandHandler<CreateQuizSessionCommand, CreateQuizSessionResponse>
    {
        private readonly IQuizSessionService _service;

        public CreateQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<CreateQuizSessionResponse> HandleAsync(CreateQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.CreateAsync(command.QuizId, cancellationToken);
    }

    internal sealed class EndQuizSessionHandler : ICommandHandler<EndQuizSessionCommand, Unit>
    {
        private readonly IQuizSessionService _service;

        public EndQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(EndQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _service.EndAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class StartQuizSessionHandler : ICommandHandler<StartQuizSessionCommand, string>
    {
        private readonly IQuizSessionService _service;

        public StartQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<string> HandleAsync(StartQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.StartAsync(command.SessionId, cancellationToken);
    }

    internal sealed class NextQuestionHandler : ICommandHandler<NextQuestionCommand, NextQuestionResult>
    {
        private readonly IQuizSessionService _service;

        public NextQuestionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<NextQuestionResult> HandleAsync(NextQuestionCommand command, CancellationToken cancellationToken) =>
            _service.NextQuestionAsync(command.SessionId, cancellationToken);
    }

    internal sealed class EndLiveQuizSessionHandler : ICommandHandler<EndLiveQuizSessionCommand, EndLiveSessionResult>
    {
        private readonly IQuizSessionService _service;

        public EndLiveQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<EndLiveSessionResult> HandleAsync(EndLiveQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.EndLiveAsync(command.SessionId, cancellationToken);
    }
}
