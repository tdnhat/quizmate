using QuizMate.Application.Abstractions.Messaging;

namespace QuizMate.Application.Leaderboards.Commands.QuizLeaderboards
{
    public sealed record SubscribeQuizLeaderboardCommand(int QuizId) : ICommand;

    internal sealed class SubscribeQuizLeaderboardCommandHandler : ICommandHandler<SubscribeQuizLeaderboardCommand, Unit>
    {
        private readonly IQuizLeaderboardSubscriptionCommandService _quizLeaderboardSubscriptionCommandService;

        public SubscribeQuizLeaderboardCommandHandler(IQuizLeaderboardSubscriptionCommandService quizLeaderboardSubscriptionCommandService)
        {
            _quizLeaderboardSubscriptionCommandService = quizLeaderboardSubscriptionCommandService;
        }

        public async Task<Unit> HandleAsync(SubscribeQuizLeaderboardCommand command, CancellationToken cancellationToken)
        {
            await _quizLeaderboardSubscriptionCommandService.SubscribeAsync(command.QuizId, cancellationToken);
            return Unit.Value;
        }
    }

    public sealed record UnsubscribeQuizLeaderboardCommand(int QuizId) : ICommand;

    internal sealed class UnsubscribeQuizLeaderboardCommandHandler : ICommandHandler<UnsubscribeQuizLeaderboardCommand, Unit>
    {
        private readonly IQuizLeaderboardSubscriptionCommandService _quizLeaderboardSubscriptionCommandService;

        public UnsubscribeQuizLeaderboardCommandHandler(IQuizLeaderboardSubscriptionCommandService quizLeaderboardSubscriptionCommandService)
        {
            _quizLeaderboardSubscriptionCommandService = quizLeaderboardSubscriptionCommandService;
        }

        public async Task<Unit> HandleAsync(UnsubscribeQuizLeaderboardCommand command, CancellationToken cancellationToken)
        {
            await _quizLeaderboardSubscriptionCommandService.UnsubscribeAsync(command.QuizId, cancellationToken);
            return Unit.Value;
        }
    }
}
