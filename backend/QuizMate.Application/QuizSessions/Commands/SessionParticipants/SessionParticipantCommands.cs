using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    public record JoinQuizSessionCommand(int SessionId, string ConnectionId, string? JoinCode = null) : ICommand<JoinSessionResult>;

    /// <summary>The connection closed; returns who left, or null when it was not a participant's connection.</summary>
    public record LeaveQuizSessionCommand(string ConnectionId) : ICommand<LeaveSessionResult?>;

    public record SubmitSessionAnswerCommand(int SessionId, int QuestionId, int AnswerId, int? TimeTaken) : ICommand<SubmitAnswerResult>;

    /// <summary>What to broadcast after a player joins; <paramref name="CurrentQuestion"/> goes to a late joiner.</summary>
    public record JoinSessionResult(ParticipantJoinedDto Joined, LiveQuestionDto? CurrentQuestion);

    public record LeaveSessionResult(int SessionId, ParticipantLeftDto Left);

    public record SubmitAnswerResult(AnswerResultDto Answer, ScoreUpdateDto Score);

    internal sealed class JoinQuizSessionCommandHandler : ICommandHandler<JoinQuizSessionCommand, JoinSessionResult>
    {
        private readonly ISessionParticipantCommandService _service;

        public JoinQuizSessionCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<JoinSessionResult> HandleAsync(JoinQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.JoinAsync(command.SessionId, command.ConnectionId, command.JoinCode, cancellationToken);
    }

    internal sealed class LeaveQuizSessionCommandHandler : ICommandHandler<LeaveQuizSessionCommand, LeaveSessionResult?>
    {
        private readonly ISessionParticipantCommandService _service;

        public LeaveQuizSessionCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<LeaveSessionResult?> HandleAsync(LeaveQuizSessionCommand command, CancellationToken cancellationToken) =>
            _service.LeaveAsync(command.ConnectionId, cancellationToken);
    }

    internal sealed class SubmitSessionAnswerCommandHandler : ICommandHandler<SubmitSessionAnswerCommand, SubmitAnswerResult>
    {
        private readonly ISessionParticipantCommandService _service;

        public SubmitSessionAnswerCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<SubmitAnswerResult> HandleAsync(SubmitSessionAnswerCommand command, CancellationToken cancellationToken) =>
            _service.SubmitAnswerAsync(command.SessionId, command.QuestionId, command.AnswerId, command.TimeTaken, cancellationToken);
    }
}
