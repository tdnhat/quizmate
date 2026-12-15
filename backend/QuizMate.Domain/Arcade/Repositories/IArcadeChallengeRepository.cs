using QuizMate.Domain.Arcade.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Arcade.Repositories
{
    public interface IArcadeChallengeRepository : IRepository<ArcadeChallenge>
    {
        IQueryable<ArcadeChallenge> GetLatestApprovedQuery();

        Task<Dictionary<int, int>> GetPlayableTopicCountsAsync(CancellationToken cancellationToken);

        Task InvalidateCatalogueAsync(CancellationToken cancellationToken);
    }
}
