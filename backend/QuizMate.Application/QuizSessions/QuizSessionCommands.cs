using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    public record CreateQuizSessionCommand(int QuizId) : ICommand<QuizSessionCreatedDto>;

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

    internal sealed class CreateQuizSessionHandler(QuizSessionService service) : ICommandHandler<CreateQuizSessionCommand, QuizSessionCreatedDto>
    {
        public Task<QuizSessionCreatedDto> HandleAsync(CreateQuizSessionCommand command, CancellationToken cancellationToken) =>
            service.CreateAsync(command.QuizId, cancellationToken);
    }

    internal sealed class EndQuizSessionHandler(QuizSessionService service) : ICommandHandler<EndQuizSessionCommand, Unit>
    {
        public async Task<Unit> HandleAsync(EndQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await service.EndAsync(command.SessionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class JoinQuizSessionHandler(QuizSessionService service) : ICommandHandler<JoinQuizSessionCommand, JoinSessionResult>
    {
        public Task<JoinSessionResult> HandleAsync(JoinQuizSessionCommand command, CancellationToken cancellationToken) =>
            service.JoinAsync(command.SessionId, command.ConnectionId, command.JoinCode, cancellationToken);
    }

    internal sealed class LeaveQuizSessionHandler(QuizSessionService service) : ICommandHandler<LeaveQuizSessionCommand, LeaveSessionResult?>
    {
        public Task<LeaveSessionResult?> HandleAsync(LeaveQuizSessionCommand command, CancellationToken cancellationToken) =>
            service.LeaveAsync(command.ConnectionId, cancellationToken);
    }

    internal sealed class StartQuizSessionHandler(QuizSessionService service) : ICommandHandler<StartQuizSessionCommand, string>
    {
        public Task<string> HandleAsync(StartQuizSessionCommand command, CancellationToken cancellationToken) =>
            service.StartAsync(command.SessionId, cancellationToken);
    }

    internal sealed class NextQuestionHandler(QuizSessionService service) : ICommandHandler<NextQuestionCommand, NextQuestionResult>
    {
        public Task<NextQuestionResult> HandleAsync(NextQuestionCommand command, CancellationToken cancellationToken) =>
            service.NextQuestionAsync(command.SessionId, cancellationToken);
    }

    internal sealed class SubmitSessionAnswerHandler(QuizSessionService service) : ICommandHandler<SubmitSessionAnswerCommand, SubmitAnswerResult>
    {
        public Task<SubmitAnswerResult> HandleAsync(SubmitSessionAnswerCommand command, CancellationToken cancellationToken) =>
            service.SubmitAnswerAsync(command.SessionId, command.QuestionId, command.AnswerId, command.TimeTaken, cancellationToken);
    }

    internal sealed class EndLiveQuizSessionHandler(QuizSessionService service) : ICommandHandler<EndLiveQuizSessionCommand, EndLiveSessionResult>
    {
        public Task<EndLiveSessionResult> HandleAsync(EndLiveQuizSessionCommand command, CancellationToken cancellationToken) =>
            service.EndLiveAsync(command.SessionId, cancellationToken);
    }
}
