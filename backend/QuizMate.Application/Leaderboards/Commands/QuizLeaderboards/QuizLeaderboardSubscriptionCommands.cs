using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.Leaderboards.Commands.QuizLeaderboards
{
    public sealed record SubscribeQuizLeaderboardCommand(int QuizId) : ICommand;

    internal sealed class SubscribeQuizLeaderboardCommandHandler : ICommandHandler<SubscribeQuizLeaderboardCommand, Unit>
    {
        private readonly IQuizLeaderboardSubscriptionCommandService _service;

        public SubscribeQuizLeaderboardCommandHandler(IQuizLeaderboardSubscriptionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(SubscribeQuizLeaderboardCommand command, CancellationToken cancellationToken)
        {
            await _service.SubscribeAsync(command.QuizId, cancellationToken);
            return Unit.Value;
        }
    }

    public sealed record UnsubscribeQuizLeaderboardCommand(int QuizId) : ICommand;

    internal sealed class UnsubscribeQuizLeaderboardCommandHandler : ICommandHandler<UnsubscribeQuizLeaderboardCommand, Unit>
    {
        private readonly IQuizLeaderboardSubscriptionCommandService _service;

        public UnsubscribeQuizLeaderboardCommandHandler(IQuizLeaderboardSubscriptionCommandService service)
        {
            _service = service;
        }

        public async Task<Unit> HandleAsync(UnsubscribeQuizLeaderboardCommand command, CancellationToken cancellationToken)
        {
            await _service.UnsubscribeAsync(command.QuizId, cancellationToken);
            return Unit.Value;
        }
    }
}
