using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    /// <summary>Uses the caller’s connection ID to subscribe it after saving the participant.</summary>
    public record JoinQuizSessionCommand(int SessionId, string? JoinCode = null) : ICommand<JoinQuizSessionResponse>;

    public record CreateGuestSessionTokenCommand(int SessionId, string JoinCode, string DisplayName) : ICommand<CreateGuestSessionTokenResponse>;

    public record LeaveQuizSessionCommand(string ConnectionId) : ICommand;

    public record SubmitQuizSessionAnswerCommand(int SessionId, SubmitQuizSessionAnswerRequest Request) : ICommand<SubmitQuizSessionAnswerResponse>;

    internal sealed class CreateGuestSessionTokenCommandHandler : ICommandHandler<CreateGuestSessionTokenCommand, CreateGuestSessionTokenResponse>
    {
        private readonly ISessionParticipantCommandService _service;

        public CreateGuestSessionTokenCommandHandler(ISessionParticipantCommandService service)
        {
            _service = service;
        }

        public Task<CreateGuestSessionTokenResponse> HandleAsync(CreateGuestSessionTokenCommand command, CancellationToken cancellationToken) =>
            _service.CreateGuestTokenAsync(command.SessionId, command.JoinCode, command.DisplayName, cancellationToken);
    }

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
