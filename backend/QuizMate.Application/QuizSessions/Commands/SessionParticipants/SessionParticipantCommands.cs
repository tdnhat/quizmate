using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    /// <summary>
    /// Joins the caller's realtime connection (the Ws-Connection-Id header) to the session: saves the participant,
    /// subscribes the connection to the session's hub and pushes the participant to the session.
    /// </summary>
    public record JoinQuizSessionCommand(int SessionId, string? JoinCode = null) : ICommand<JoinQuizSessionResponse>;

    /// <summary>The connection closed: marks the participant on it, if any, as having left and pushes it.</summary>
    public record LeaveQuizSessionCommand(string ConnectionId) : ICommand;

    /// <summary>Saves the caller's answer, pushes the new score to the session and returns the result to the caller.</summary>
    public record SubmitQuizSessionAnswerCommand(int SessionId, SubmitQuizSessionAnswerRequest Request) : ICommand<SubmitQuizSessionAnswerResponse>;

    internal sealed class JoinQuizSessionCommandHandler : ICommandHandler<JoinQuizSessionCommand, JoinQuizSessionResponse>
    {
        private readonly ISessionParticipantCommandService _service;

        public JoinQuizSessionCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<JoinQuizSessionResponse> HandleAsync(JoinQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.JoinAsync(command.SessionId, command.JoinCode, cancellationToken);
    }

    internal sealed class LeaveQuizSessionCommandHandler : ICommandHandler<LeaveQuizSessionCommand, Unit>
    {
        private readonly ISessionParticipantCommandService _service;

        public LeaveQuizSessionCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(LeaveQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _service.LeaveAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class SubmitQuizSessionAnswerCommandHandler : ICommandHandler<SubmitQuizSessionAnswerCommand, SubmitQuizSessionAnswerResponse>
    {
        private readonly ISessionParticipantCommandService _service;

        public SubmitQuizSessionAnswerCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<SubmitQuizSessionAnswerResponse> HandleAsync(SubmitQuizSessionAnswerCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAnswerAsync(command.SessionId, command.Request, cancellationToken);
    }
}
