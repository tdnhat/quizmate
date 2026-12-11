using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    public record JoinQuizSessionCommand(int SessionId, string? JoinCode = null) : ICommand<JoinQuizSessionResponse>;

    public record CreateGuestSessionTokenCommand(int SessionId, string JoinCode, string DisplayName) : ICommand<CreateGuestSessionTokenResponse>;

    public record LeaveQuizSessionCommand(string ConnectionId) : ICommand;

    public record SubmitQuizSessionAnswerCommand(int SessionId, SubmitQuizSessionAnswerRequest Request) : ICommand<SubmitQuizSessionAnswerResponse>;

    internal sealed class CreateGuestSessionTokenCommandHandler : ICommandHandler<CreateGuestSessionTokenCommand, CreateGuestSessionTokenResponse>
    {
        private readonly ISessionParticipantCommandService _sessionParticipantCommandService;

        public CreateGuestSessionTokenCommandHandler(ISessionParticipantCommandService sessionParticipantCommandService)
        {
            _sessionParticipantCommandService = sessionParticipantCommandService;
        }

        public Task<CreateGuestSessionTokenResponse> HandleAsync(CreateGuestSessionTokenCommand command, CancellationToken cancellationToken) =>
            _sessionParticipantCommandService.CreateGuestTokenAsync(command.SessionId, command.JoinCode, command.DisplayName, cancellationToken);
    }

    internal sealed class JoinQuizSessionCommandHandler : ICommandHandler<JoinQuizSessionCommand, JoinQuizSessionResponse>
    {
        private readonly ISessionParticipantCommandService _sessionParticipantCommandService;

        public JoinQuizSessionCommandHandler(ISessionParticipantCommandService sessionParticipantCommandService)
        {
            _sessionParticipantCommandService = sessionParticipantCommandService;
        }

        public Task<JoinQuizSessionResponse> HandleAsync(JoinQuizSessionCommand command, CancellationToken cancellationToken) =>
            _sessionParticipantCommandService.JoinAsync(command.SessionId, command.JoinCode, cancellationToken);
    }

    internal sealed class LeaveQuizSessionCommandHandler : ICommandHandler<LeaveQuizSessionCommand, Unit>
    {
        private readonly ISessionParticipantCommandService _sessionParticipantCommandService;

        public LeaveQuizSessionCommandHandler(ISessionParticipantCommandService sessionParticipantCommandService)
        {
            _sessionParticipantCommandService = sessionParticipantCommandService;
        }

        public async Task<Unit> HandleAsync(LeaveQuizSessionCommand command, CancellationToken cancellationToken)
        {
            await _sessionParticipantCommandService.LeaveAsync(command.ConnectionId, cancellationToken);
            return Unit.Value;
        }
    }

    internal sealed class SubmitQuizSessionAnswerCommandHandler : ICommandHandler<SubmitQuizSessionAnswerCommand, SubmitQuizSessionAnswerResponse>
    {
        private readonly ISessionParticipantCommandService _sessionParticipantCommandService;

        public SubmitQuizSessionAnswerCommandHandler(ISessionParticipantCommandService sessionParticipantCommandService)
        {
            _sessionParticipantCommandService = sessionParticipantCommandService;
        }

        public Task<SubmitQuizSessionAnswerResponse> HandleAsync(SubmitQuizSessionAnswerCommand command, CancellationToken cancellationToken) =>
            _sessionParticipantCommandService.SubmitAnswerAsync(command.SessionId, command.Request, cancellationToken);
    }
}
