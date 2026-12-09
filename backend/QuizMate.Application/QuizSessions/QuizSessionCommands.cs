using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId) : ICommand<CreateQuizSessionResponse>;

    /// <summary>Ends a session over REST (host only).</summary>
    public record EndQuizSessionCommand(int SessionId) : ICommand;

    public record JoinQuizSessionCommand(int SessionId, string ConnectionId, string? JoinCode = null) : ICommand<JoinSessionResult>;

    /// <summary>The connection closed; returns who left, or null when it was not a participant's connection.</summary>
    public record LeaveQuizSessionCommand(string ConnectionId) : ICommand<LeaveSessionResult?>;

    /// <summary>Starts the session (host only) and returns the quiz title.</summary>
    public record StartQuizSessionCommand(int SessionId) : ICommand<string>;

    public record NextQuestionCommand(int SessionId) : ICommand<NextQuestionResult>;

    public record SubmitSessionAnswerCommand(int SessionId, int QuestionId, int AnswerId, int? TimeTaken) : ICommand<SubmitAnswerResult>;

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

    internal sealed class JoinQuizSessionHandler : ICommandHandler<JoinQuizSessionCommand, JoinSessionResult>
    {
        private readonly IQuizSessionService _service;

        public JoinQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<JoinSessionResult> HandleAsync(JoinQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.JoinAsync(command.SessionId, command.ConnectionId, command.JoinCode, cancellationToken);
    }

    internal sealed class LeaveQuizSessionHandler : ICommandHandler<LeaveQuizSessionCommand, LeaveSessionResult?>
    {
        private readonly IQuizSessionService _service;

        public LeaveQuizSessionHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<LeaveSessionResult?> HandleAsync(LeaveQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.LeaveAsync(command.ConnectionId, cancellationToken);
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

    internal sealed class SubmitSessionAnswerHandler : ICommandHandler<SubmitSessionAnswerCommand, SubmitAnswerResult>
    {
        private readonly IQuizSessionService _service;

        public SubmitSessionAnswerHandler(IQuizSessionService service)
        {
            _service = service;
        }

        public Task<SubmitAnswerResult> HandleAsync(SubmitSessionAnswerCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAnswerAsync(command.SessionId, command.QuestionId, command.AnswerId, command.TimeTaken, cancellationToken);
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
