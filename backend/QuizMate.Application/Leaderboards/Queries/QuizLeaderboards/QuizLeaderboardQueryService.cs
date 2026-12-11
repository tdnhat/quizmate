using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Leaderboards.Requests;
using QuizMate.Contracts.Leaderboards.Responses;

namespace QuizMate.Application.Leaderboards.Queries.QuizLeaderboards
{
    internal sealed class QuizLeaderboardQueryService : IQuizLeaderboardQueryService
    {
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly ILeaderboardStore _leaderboardStore;
        private readonly IQuizLeaderboardManager _quizLeaderboardManager;
        private readonly IQuizLeaderboardEntryProvider _quizLeaderboardEntryProvider;
        private readonly ICurrentUser _currentUser;

        public QuizLeaderboardQueryService(IQuizPermissionChecker quizPermissionChecker
            , ILeaderboardStore leaderboardStore
            , IQuizLeaderboardManager quizLeaderboardManager
            , IQuizLeaderboardEntryProvider quizLeaderboardEntryProvider
            , ICurrentUser currentUser)
        {
            _quizPermissionChecker = quizPermissionChecker;
            _leaderboardStore = leaderboardStore;
            _quizLeaderboardManager = quizLeaderboardManager;
            _quizLeaderboardEntryProvider = quizLeaderboardEntryProvider;
            _currentUser = currentUser;
        }

        public async Task<QuizLeaderboardResponse> GetAsync(int quizId
            , GetQuizLeaderboardRequest request
            , CancellationToken cancellationToken)
        {
            await _quizPermissionChecker.EnsureCanReadAsync(quizId, cancellationToken);
            await _quizLeaderboardManager.EnsurePopulatedAsync(quizId, cancellationToken);

            var currentUserId = _currentUser.Id;
            var topEntries = await _leaderboardStore.GetTopAsync(quizId, request.Top, cancellationToken);
            var currentUserRank = await _leaderboardStore.GetRankAsync(quizId, currentUserId, cancellationToken);
            var totalRankedUsers = await _leaderboardStore.GetTotalCountAsync(quizId, cancellationToken);

            var userIdsToLoad = topEntries.Select(entry => entry.UserId).ToHashSet();
            if (currentUserRank.HasValue)
            {
                userIdsToLoad.Add(currentUserId);
            }

            if (userIdsToLoad.Count == 0)
            {
                return new QuizLeaderboardResponse
                {
                    QuizId = quizId,
                    Entries = [],
                    CurrentUserRank = null,
                    CurrentUserEntry = null,
                    TotalRankedUsers = totalRankedUsers,
                };
            }

            var entriesByUser = await _quizLeaderboardEntryProvider.GetByUsersAsync(quizId, userIdsToLoad, cancellationToken);
            var entries = LeaderboardRanking.ToRankedEntries(topEntries, entriesByUser);

            QuizLeaderboardEntryResponse? currentUserEntry = null;
            if (currentUserRank.HasValue && entriesByUser.TryGetValue(currentUserId, out var currentUserDetails))
            {
                currentUserDetails.Rank = currentUserRank.Value;
                currentUserEntry = currentUserDetails;
            }

            return new QuizLeaderboardResponse
            {
                QuizId = quizId,
                Entries = entries,
                CurrentUserRank = currentUserRank,
                CurrentUserEntry = currentUserEntry,
                TotalRankedUsers = totalRankedUsers,
            };
        }
    }
}
