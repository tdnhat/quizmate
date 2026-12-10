using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Leaderboards.Commands.QuizLeaderboards
{
    internal interface IQuizLeaderboardSubscriptionCommandService : IFeatureService
    {
        Task SubscribeAsync(int quizId, CancellationToken cancellationToken);
        Task UnsubscribeAsync(int quizId, CancellationToken cancellationToken);
    }
}
