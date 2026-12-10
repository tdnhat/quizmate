using Microsoft.EntityFrameworkCore;
using QuizMate.Contracts.Leaderboards.Responses;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Leaderboards
{
    internal sealed class QuizLeaderboardEntryReader : IQuizLeaderboardEntryReader
    {
        private readonly IResultRepository _resultRepository;

        public QuizLeaderboardEntryReader(IResultRepository resultRepository)
        {
            _resultRepository = resultRepository;
        }

        public async Task<Dictionary<int, QuizLeaderboardEntryResponse>> GetByUsersAsync(int quizId
            , IReadOnlyCollection<int> userIds
            , CancellationToken cancellationToken)
        {
            if (userIds.Count == 0)
            {
                return new Dictionary<int, QuizLeaderboardEntryResponse>();
            }

            return await _resultRepository
                .GetBestQueryByQuiz(quizId, userIds)
                .AsNoTracking()
                .Select(QuizLeaderboardEntryResponse.GetSelection())
                .ToDictionaryAsync(entry => entry.UserId, cancellationToken);
        }

        public async Task<List<QuizLeaderboardEntryResponse>> ListRankedAsync(int quizId
            , IReadOnlyList<LeaderboardScoreEntry> rankedScores
            , CancellationToken cancellationToken)
        {
            if (rankedScores.Count == 0)
            {
                return [];
            }

            var userIds = rankedScores.Select(entry => entry.UserId).Distinct().ToArray();
            var entriesByUser = await GetByUsersAsync(quizId, userIds, cancellationToken);

            var entries = new List<QuizLeaderboardEntryResponse>(rankedScores.Count);
            for (var index = 0; index < rankedScores.Count; index++)
            {
                if (entriesByUser.TryGetValue(rankedScores[index].UserId, out var entry))
                {
                    entry.Rank = index + 1;
                    entries.Add(entry);
                }
            }

            return entries;
        }
    }
}
